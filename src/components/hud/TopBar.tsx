import {
  Accessibility,
  Box,
  FileUp,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'
import { SCHEME_LIST } from '@/data/schemes'
import { useAcademicStore } from '@/store/useAcademicStore'
import type { CameraViewMode } from '@/types/academic'

interface TopBarProps {
  onJumpToLab: () => void
}

const VIEW_TABS: { id: CameraViewMode; label: string; icon: typeof Box }[] = [
  { id: 'OVERVIEW', label: 'Landscape', icon: Box },
  { id: 'SIMULATOR', label: 'Simulator', icon: SlidersHorizontal },
  { id: 'CUTOFFS', label: 'Cutoffs', icon: Layers },
]

export function TopBar({ onJumpToLab }: TopBarProps) {
  const {
    profile,
    cameraMode,
    is2DMode,
    setSchemeId,
    setLateralEntry,
    setCameraMode,
    set2DMode,
    setIngestOpen,
  } = useAcademicStore()

  return (
    <>
      {/* Desktop & Mobile Top Header */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#0d0d0d]/90 px-3 py-2.5 text-white backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-baseline gap-1 font-extrabold tracking-tight">
              <span className="text-base text-[#f6d400]">VTU</span>
              <span className="font-[family-name:var(--font-script)] text-lg text-white">
                unlocked
              </span>
            </span>

            <select
              aria-label="VTU Scheme"
              value={profile.schemeId}
              onChange={(e) => setSchemeId(e.target.value)}
              className="rounded-lg border border-white/15 bg-[#141417] px-2 py-1 font-mono text-xs text-white focus:border-[#f6d400] focus:outline-none"
            >
              {SCHEME_LIST.map((s) => (
                <option key={s.schemeId} value={s.schemeId}>
                  {s.schemeId} Scheme
                </option>
              ))}
            </select>

            <label className="hidden cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-[#141417] px-2.5 py-1 text-xs text-white/80 sm:inline-flex">
              <input
                type="checkbox"
                checked={Boolean(profile.isLateralEntry)}
                onChange={(e) => setLateralEntry(e.target.checked)}
                className="accent-[#f6d400]"
              />
              Lateral
            </label>
          </div>

          {/* Desktop View Mode Switcher */}
          <nav className="hidden items-center gap-1 rounded-full border border-white/10 bg-[#141417] p-1 md:flex">
            {VIEW_TABS.map((tab) => {
              const Icon = tab.icon
              const active = !is2DMode && cameraMode === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    set2DMode(false)
                    setCameraMode(tab.id)
                    onJumpToLab()
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#f6d400] text-[#0d0d0d]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              )
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIngestOpen(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#f6d400] px-3 py-1.5 text-xs font-bold text-[#0d0d0d] transition hover:brightness-105"
            >
              <FileUp className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Import / Edit</span>
              <span className="sm:hidden">Marks</span>
            </button>

            <button
              type="button"
              onClick={() => set2DMode(!is2DMode)}
              aria-pressed={is2DMode}
              title="Toggle 2D High-Contrast Accessible Mode"
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                is2DMode
                  ? 'border-[#f6d400] bg-[#f6d400]/15 text-[#f6d400]'
                  : 'border-white/15 bg-[#141417] text-white/80 hover:text-white'
              }`}
            >
              <Accessibility className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {is2DMode ? '3D View' : '2D Mode'}
              </span>
              <span className="sm:hidden">{is2DMode ? '3D' : '2D'}</span>
            </button>

            <span
              title="100% Local IndexedDB Storage"
              className="hidden items-center gap-1 font-mono text-[10px] text-emerald-400 lg:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              LOCAL
            </span>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Thumb Dock (< 768px) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-white/15 bg-[#0d0d0d]/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 backdrop-blur-md md:hidden"
      >
        {VIEW_TABS.map((tab) => {
          const Icon = tab.icon
          const active = !is2DMode && cameraMode === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                set2DMode(false)
                setCameraMode(tab.id)
                onJumpToLab()
              }}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition ${
                active ? 'text-[#f6d400]' : 'text-white/65'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          )
        })}

        <button
          type="button"
          onClick={() => set2DMode(!is2DMode)}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition ${
            is2DMode ? 'text-[#f6d400]' : 'text-white/65'
          }`}
        >
          <Accessibility className="h-4 w-4" />
          {is2DMode ? '3D Lab' : '2D Mode'}
        </button>
      </nav>
    </>
  )
}
