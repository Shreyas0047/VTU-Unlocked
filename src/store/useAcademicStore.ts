import { create } from 'zustand'
import {
  getSubjectsForDepartmentSemester,
  type FirstYearCycle,
  type VtuDepartment,
} from '@/data/branchSubjects'
import { getSchemeOrDefault } from '@/data/schemes'
import { applySimulation } from '@/engine/scenarioDiff'
import type {
  CameraViewMode,
  CourseAttempt,
  ParsedImportRow,
  SimulationState,
  StudentAcademicProfile,
} from '@/types/academic'
import {
  clearLocalProfile,
  loadProfileLocally,
  saveProfileLocally,
} from './persistence'

const DEFAULT_SIMULATION: SimulationState = {
  targetCgpa: 8.0,
  remainingCredits: 40,
  seeAdjustments: {},
  cieAdjustments: {},
  revaluationOverrides: {},
  simulatedClearedCourseIds: [],
  activePlacementPresetId: 'core-eng',
}

function createEmptyProfile(): StudentAcademicProfile {
  return {
    usn: '',
    schemeId: '2022',
    department: 'CSE',
    isLateralEntry: false,
    semesters: [],
    updatedAt: new Date().toISOString(),
  }
}

interface AcademicStore {
  profile: StudentAcademicProfile
  simulation: SimulationState
  activeSemesterNumber: number
  selectedCourseId: string | null
  cameraMode: CameraViewMode
  is2DMode: boolean
  reducedMotion: boolean
  isIngestOpen: boolean
  isHydrated: boolean

  hydrate: () => Promise<void>
  setSchemeId: (schemeId: string) => void
  setDepartment: (department: VtuDepartment) => void
  loadDepartmentSemesterSubjects: (
    department: VtuDepartment,
    semesterNumber: number,
    cycle?: FirstYearCycle
  ) => void
  fillPendingSemesterMarks: (semesterNumber: number, targetTotal: number) => void
  setLateralEntry: (isLateral: boolean) => void
  setUsn: (usn: string) => void
  importParsedRows: (
    rows: ParsedImportRow[],
    options?: { usn?: string; schemeId?: string; replaceExisting?: boolean }
  ) => void
  upsertCourse: (semesterNumber: number, course: CourseAttempt) => void
  deleteCourse: (semesterNumber: number, courseId: string) => void
  resetAllData: () => Promise<void>

  setActiveSemester: (semesterNumber: number) => void
  selectCourse: (courseId: string | null) => void
  setCameraMode: (mode: CameraViewMode) => void
  set2DMode: (enabled: boolean) => void
  setReducedMotion: (enabled: boolean) => void
  setIngestOpen: (open: boolean) => void

  setTargetCgpa: (target: number) => void
  setRemainingCredits: (credits: number) => void
  setSeeAdjustment: (courseId: string, marks: number | undefined) => void
  setCieAdjustment: (courseId: string, marks: number | undefined) => void
  setRevaluationOverride: (courseId: string, marks: number | undefined) => void
  toggleSimulatedCleared: (courseId: string) => void
  setActivePlacementPresetId: (presetId: string) => void
  addCustomCutoff: (label: string, minCgpa: number) => void
  removeCustomCutoff: (id: string) => void
  commitSimulationToProfile: () => void
  resetSimulation: () => void
}

const initialProfile = createEmptyProfile()

function persist(profile: StudentAcademicProfile) {
  void saveProfileLocally({
    ...profile,
    updatedAt: new Date().toISOString(),
  })
}

export const useAcademicStore = create<AcademicStore>((set, get) => ({
  profile: initialProfile,
  simulation: DEFAULT_SIMULATION,
  activeSemesterNumber: 1,
  selectedCourseId: null,
  cameraMode: 'OVERVIEW',
  is2DMode: false,
  reducedMotion:
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  isIngestOpen: false,
  isHydrated: false,

  hydrate: async () => {
    const saved = await loadProfileLocally()
    if (saved && saved.semesters.length > 0) {
      const lastSem =
        saved.semesters[saved.semesters.length - 1]?.semesterNumber ?? 1
      set({
        profile: saved,
        activeSemesterNumber: lastSem,
        selectedCourseId:
          saved.semesters.find((s) => s.semesterNumber === lastSem)?.courses[0]
            ?.id ?? null,
        isHydrated: true,
      })
    } else {
      set({ isHydrated: true })
    }
  },

  setSchemeId: (schemeId) => {
    const next = { ...get().profile, schemeId }
    persist(next)
    set({ profile: next })
  },

  setDepartment: (department) => {
    const next = { ...get().profile, department }
    persist(next)
    set({ profile: next })
  },

  loadDepartmentSemesterSubjects: (department, semesterNumber, cycle) => {
    const current = get().profile
    const templateSubjects = getSubjectsForDepartmentSemester(
      department,
      semesterNumber,
      { schemeId: current.schemeId, cycle }
    )
    if (templateSubjects.length === 0) return

    const next = structuredClone(current)
    next.department = department

    let sem = next.semesters.find((s) => s.semesterNumber === semesterNumber)
    if (!sem) {
      sem = {
        semesterNumber,
        label: `Sem ${semesterNumber}`,
        courses: [],
      }
      next.semesters.push(sem)
      next.semesters.sort((a, b) => a.semesterNumber - b.semesterNumber)
    }

    for (const def of templateSubjects) {
      const exists = sem.courses.some(
        (c) => c.subjectCode.toUpperCase() === def.code.toUpperCase()
      )
      if (!exists) {
        sem.courses.push({
          id: `dept-${department}-${semesterNumber}-${def.code}`,
          subjectCode: def.code,
          subjectTitle: def.title,
          credits: def.credits,
          maxCie: def.maxCie,
          maxSee: def.maxSee,
          totalMarks: 0,
          status: 'PENDING',
          isAudit: def.category === 'AUDIT',
        })
      }
    }

    persist(next)
    set({
      profile: next,
      activeSemesterNumber: semesterNumber,
      selectedCourseId: sem.courses[0]?.id ?? null,
    })
  },

  fillPendingSemesterMarks: (semesterNumber, targetTotal) => {
    const current = get().profile
    const scheme = getSchemeOrDefault(current.schemeId)
    const next = structuredClone(current)
    const sem = next.semesters.find((s) => s.semesterNumber === semesterNumber)
    if (!sem) return

    const clamped = Math.max(0, Math.min(100, Math.round(targetTotal)))
    sem.courses = sem.courses.map((c) => {
      if (c.status !== 'PENDING') return c
      const def = scheme.subjects[c.subjectCode.toUpperCase()]
      const maxCie = c.maxCie ?? def?.maxCie ?? scheme.defaultMaxCie
      const maxSee = c.maxSee ?? def?.maxSee ?? scheme.defaultMaxSee
      if (maxSee === 0) {
        const cie = Math.min(maxCie, clamped)
        return { ...c, cieMarks: cie, seeMarks: 0, totalMarks: cie, status: undefined }
      }
      const cie = Math.min(maxCie, Math.ceil(clamped * (maxCie / (maxCie + maxSee))))
      const see = Math.min(maxSee, Math.max(0, clamped - cie))
      return {
        ...c,
        cieMarks: cie,
        seeMarks: see,
        totalMarks: cie + see,
        status: undefined,
      }
    })

    persist(next)
    set({ profile: next })
  },

  setLateralEntry: (isLateralEntry) => {
    const next = { ...get().profile, isLateralEntry }
    persist(next)
    set({ profile: next })
  },

  setUsn: (usn) => {
    const next = { ...get().profile, usn: usn.trim().toUpperCase() }
    persist(next)
    set({ profile: next })
  },

  importParsedRows: (rows, options) => {
    const current = get().profile
    const schemeId = options?.schemeId ?? current.schemeId
    const scheme = getSchemeOrDefault(schemeId)

    const baseSemesters = options?.replaceExisting
      ? []
      : structuredClone(current.semesters)

    for (const row of rows) {
      let sem = baseSemesters.find(
        (s) => s.semesterNumber === row.semesterNumber
      )
      if (!sem) {
        sem = {
          semesterNumber: row.semesterNumber,
          label: `Sem ${row.semesterNumber}`,
          courses: [],
        }
        baseSemesters.push(sem)
      }

      const code = row.subjectCode.trim().toUpperCase()
      const def = scheme.subjects[code]
      const course: CourseAttempt = {
        id: row.id || `${row.semesterNumber}-${code}-${Date.now()}`,
        subjectCode: code,
        subjectTitle: row.subjectTitle || def?.title || code,
        credits: row.credits ?? def?.credits ?? 3,
        cieMarks: row.cieMarks,
        seeMarks: row.seeMarks,
        maxCie: row.maxCie ?? def?.maxCie,
        maxSee: row.maxSee ?? def?.maxSee,
        totalMarks: row.totalMarks,
        status: row.status,
        isAudit: row.isAudit ?? def?.category === 'AUDIT',
      }

      const existingIdx = sem.courses.findIndex((c) => c.subjectCode === code)
      if (existingIdx >= 0) {
        sem.courses[existingIdx] = course
      } else {
        sem.courses.push(course)
      }
    }

    baseSemesters.sort((a, b) => a.semesterNumber - b.semesterNumber)

    const nextProfile: StudentAcademicProfile = {
      ...current,
      usn: options?.usn ? options.usn.trim().toUpperCase() : current.usn,
      schemeId,
      semesters: baseSemesters,
      updatedAt: new Date().toISOString(),
    }

    const lastSem =
      baseSemesters[baseSemesters.length - 1]?.semesterNumber ?? 1
    persist(nextProfile)
    set({
      profile: nextProfile,
      simulation: DEFAULT_SIMULATION,
      activeSemesterNumber: lastSem,
      selectedCourseId:
        baseSemesters.find((s) => s.semesterNumber === lastSem)?.courses[0]
          ?.id ?? null,
    })
  },

  upsertCourse: (semesterNumber, course) => {
    const next = structuredClone(get().profile)
    let sem = next.semesters.find((s) => s.semesterNumber === semesterNumber)
    if (!sem) {
      sem = {
        semesterNumber,
        label: `Sem ${semesterNumber}`,
        courses: [],
      }
      next.semesters.push(sem)
      next.semesters.sort((a, b) => a.semesterNumber - b.semesterNumber)
    }
    const idx = sem.courses.findIndex((c) => c.id === course.id)
    if (idx >= 0) {
      sem.courses[idx] = course
    } else {
      sem.courses.push(course)
    }
    persist(next)
    set({ profile: next, selectedCourseId: course.id })
  },

  deleteCourse: (semesterNumber, courseId) => {
    const next = structuredClone(get().profile)
    const sem = next.semesters.find((s) => s.semesterNumber === semesterNumber)
    if (!sem) return
    sem.courses = sem.courses.filter((c) => c.id !== courseId)
    next.semesters = next.semesters.filter((s) => s.courses.length > 0)
    persist(next)
    set({ profile: next })
  },

  resetAllData: async () => {
    await clearLocalProfile()
    set({
      profile: createEmptyProfile(),
      simulation: DEFAULT_SIMULATION,
      activeSemesterNumber: 1,
      selectedCourseId: null,
    })
  },

  setActiveSemester: (semesterNumber) => {
    const sem = get().profile.semesters.find(
      (s) => s.semesterNumber === semesterNumber
    )
    set({
      activeSemesterNumber: semesterNumber,
      selectedCourseId: sem?.courses[0]?.id ?? null,
    })
  },

  selectCourse: (courseId) => set({ selectedCourseId: courseId }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  set2DMode: (is2DMode) => set({ is2DMode }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setIngestOpen: (isIngestOpen) => set({ isIngestOpen }),

  setTargetCgpa: (targetCgpa) =>
    set((s) => ({ simulation: { ...s.simulation, targetCgpa } })),

  setRemainingCredits: (remainingCredits) =>
    set((s) => ({ simulation: { ...s.simulation, remainingCredits } })),

  setSeeAdjustment: (courseId, marks) =>
    set((s) => {
      const next = { ...s.simulation.seeAdjustments }
      if (marks === undefined) delete next[courseId]
      else next[courseId] = marks
      return { simulation: { ...s.simulation, seeAdjustments: next } }
    }),

  setCieAdjustment: (courseId, marks) =>
    set((s) => {
      const next = { ...s.simulation.cieAdjustments }
      if (marks === undefined) delete next[courseId]
      else next[courseId] = marks
      return { simulation: { ...s.simulation, cieAdjustments: next } }
    }),

  setRevaluationOverride: (courseId, marks) =>
    set((s) => {
      const next = { ...s.simulation.revaluationOverrides }
      if (marks === undefined) delete next[courseId]
      else next[courseId] = marks
      return { simulation: { ...s.simulation, revaluationOverrides: next } }
    }),

  toggleSimulatedCleared: (courseId) =>
    set((s) => {
      const exists = s.simulation.simulatedClearedCourseIds.includes(courseId)
      const next = exists
        ? s.simulation.simulatedClearedCourseIds.filter((id) => id !== courseId)
        : [...s.simulation.simulatedClearedCourseIds, courseId]
      return {
        simulation: { ...s.simulation, simulatedClearedCourseIds: next },
      }
    }),

  setActivePlacementPresetId: (activePlacementPresetId) =>
    set((s) => ({
      simulation: { ...s.simulation, activePlacementPresetId },
    })),

  addCustomCutoff: (label, minCgpa) =>
    set((s) => ({
      simulation: {
        ...s.simulation,
        customCutoffs: [
          ...(s.simulation.customCutoffs ?? []),
          {
            id: `custom-${Date.now()}`,
            label: label.trim() || 'Custom Drive',
            minCgpa: Math.max(0, Math.min(10, minCgpa)),
          },
        ],
      },
    })),

  removeCustomCutoff: (id) =>
    set((s) => ({
      simulation: {
        ...s.simulation,
        customCutoffs: (s.simulation.customCutoffs ?? []).filter(
          (c) => c.id !== id
        ),
      },
    })),

  commitSimulationToProfile: () => {
    const { profile, simulation } = get()
    const scheme = getSchemeOrDefault(profile.schemeId)
    const nextProfile = applySimulation(profile, simulation, scheme)
    persist(nextProfile)
    set({
      profile: nextProfile,
      simulation: {
        ...simulation,
        seeAdjustments: {},
        cieAdjustments: {},
        revaluationOverrides: {},
        simulatedClearedCourseIds: [],
      },
    })
  },

  resetSimulation: () => set({ simulation: DEFAULT_SIMULATION }),
}))
