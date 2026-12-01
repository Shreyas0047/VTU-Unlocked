import { openDB } from 'idb'
import type { StudentAcademicProfile } from '@/types/academic'

const DB_NAME = 'vtu-unlocked-db'
const DB_VERSION = 1
const STORE_NAME = 'profiles'
const ACTIVE_KEY = 'active-profile'
const LS_FALLBACK_KEY = 'vtu_unlocked_active_profile'
const LEGACY_DEMO_USNS = new Set(['1RV22CS042', '1MS22CS108', '1BI23CS405'])

function isLegacyDemoProfile(profile: StudentAcademicProfile): boolean {
  return (
    Boolean(profile.usn && LEGACY_DEMO_USNS.has(profile.usn)) &&
    profile.updatedAt === '2026-12-01T10:00:00Z'
  )
}

async function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    },
  })
}

export async function saveProfileLocally(
  profile: StudentAcademicProfile
): Promise<void> {
  try {
    const db = await getDb()
    await db.put(STORE_NAME, profile, ACTIVE_KEY)
  } catch {
    // Fallback for environments where IndexedDB is unavailable
    try {
      localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(profile))
    } catch {
      // Ignore storage quota errors
    }
  }
}

export async function loadProfileLocally(): Promise<StudentAcademicProfile | null> {
  try {
    const db = await getDb()
    const stored = (await db.get(STORE_NAME, ACTIVE_KEY)) as
      | StudentAcademicProfile
      | undefined
    if (stored) {
      if (isLegacyDemoProfile(stored)) {
        await clearLocalProfile()
        return null
      }
      return stored
    }
  } catch {
    // Fall through to localStorage
  }

  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as StudentAcademicProfile
      if (isLegacyDemoProfile(parsed)) {
        await clearLocalProfile()
        return null
      }
      return parsed
    }
  } catch {
    // Ignore parse errors
  }

  return null
}

export async function clearLocalProfile(): Promise<void> {
  try {
    const db = await getDb()
    await db.delete(STORE_NAME, ACTIVE_KEY)
  } catch {
    // Ignore
  }
  try {
    localStorage.removeItem(LS_FALLBACK_KEY)
  } catch {
    // Ignore
  }
}
