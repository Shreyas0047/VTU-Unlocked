import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Download, FileUp, Pencil, Printer, RotateCcw, ShieldCheck } from 'lucide-react'
import { getSchemeOrDefault } from '@/data/schemes'
import { calculateCumulativeCgpa } from '@/engine/gpaCalculator'
import { applySimulation, computeScenarioDiff } from '@/engine/scenarioDiff'
import { useAcademicStore } from '@/store/useAcademicStore'
import { MoltenHero } from '@/components/molten/MoltenHero'
import { MoltenLiquidGrid } from '@/components/molten/MoltenLiquidGrid'
import { TopBar } from '@/components/hud/TopBar'
import { SimulatorPanel } from '@/components/hud/SimulatorPanel'
import { IngestModal } from '@/components/hud/IngestModal'
import { Accessible2DView } from '@/components/fallback/Accessible2DView'

const CanvasRoot = lazy(() =>
  import('@/scene/CanvasRoot').then((m) => ({ default: m.CanvasRoot }))
)

export function App() {
  const {
    profile,
    simulation,
    cameraMode,
    is2DMode,
    reducedMotion,
    hydrate,
    setCameraMode,
    setIngestOpen,
    resetAllData,
  } = useAcademicStore()

  const labRef = useRef<HTMLElement | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  const scheme = getSchemeOrDefault(profile.schemeId)
  const simProfile = useMemo(
    () => applySimulation(profile, simulation, scheme),
    [profile, simulation, scheme]
  )

  const simCalc = useMemo(
    () =>
      calculateCumulativeCgpa(simProfile.semesters, scheme, {
        isLateralEntry: simProfile.isLateralEntry,
      }),
    [simProfile, scheme]
  )

  const diff = useMemo(
    () => computeScenarioDiff(profile, simulation, scheme),
    [profile, simulation, scheme]
  )

  const jumpToLab = () => {
    labRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  const copySummary = async () => {
    const label =
      profile.semesters.length === 1
        ? `Sem ${profile.semesters[0].semesterNumber} SGPA`
        : 'CGPA'
    const text = `VTU Unlocked${profile.usn ? ` (${profile.usn})` : ''} | ${label}: ${simCalc.displayCgpa.toFixed(2)} | ${simCalc.percentage.toFixed(1)}% | Credits: ${simCalc.totalEarnedCredits}/${simCalc.totalRegisteredCredits} | Backlogs: ${simCalc.activeBacklogs}`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Ignore clipboard errors
    }
  }

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `vtu-unlocked-${profile.usn || 'profile'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-[#0d0d0d] pb-16 text-white md:pb-0">
      <TopBar onJumpToLab={jumpToLab} />

      <main>
        <MoltenHero
          cgpa={simCalc.displayCgpa}
          percentage={simCalc.percentage}
          activeBacklogs={simCalc.activeBacklogs}
          onJumpToLab={jumpToLab}
        />

        {/* Interactive 3D Lab or 2D Accessible Fallback */}
        <section
          ref={labRef}
          id="lab"
          aria-label="Interactive Academic Workspace"
          className="scroll-mt-14 bg-[#0b0c10] py-6 sm:py-10"
        >
          {is2DMode ? (
            <Accessible2DView />
          ) : (
            <div className="mx-auto max-w-7xl px-3 sm:px-6">
              {/* Live Lab Header */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#141417] px-4 py-3">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#f6d400]">
                    3D Spatial Lab · {cameraMode}
                  </span>
                  <span className="font-mono text-sm font-bold tabular-nums text-white">
                    {profile.semesters.length === 1
                      ? `Sem ${profile.semesters[0].semesterNumber} SGPA`
                      : 'CGPA'}{' '}
                    {simCalc.displayCgpa.toFixed(2)}
                    {diff.cgpaDelta !== 0 && (
                      <span className="ml-1.5 text-amber-300">
                        ({diff.cgpaDelta > 0 ? '+' : ''}
                        {diff.cgpaDelta.toFixed(2)})
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-white/65">
                    {simCalc.totalEarnedCredits}/{simCalc.totalRegisteredCredits} Credits
                  </span>
                </div>

                {/* 1-Tap Camera Preset Chips + Quick Edit + Copy */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['OVERVIEW', 'SIMULATOR', 'CUTOFFS'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCameraMode(m)}
                      className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                        cameraMode === m
                          ? 'bg-[#f6d400] text-[#0d0d0d]'
                          : 'border border-white/15 bg-[#0d0d0d] text-white/75 hover:text-white'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setIngestOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0d0d0d] px-2.5 py-1 font-mono text-[11px] font-bold text-white/85 hover:border-[#f6d400]"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                  {profile.semesters.length > 0 && (
                    <button
                      type="button"
                      onClick={() => void copySummary()}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0d0d0d] px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-300 hover:border-emerald-400"
                    >
                      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copied ? 'Copied' : 'Share'}
                    </button>
                  )}
                </div>
              </div>

              {/* Split Stage: Mobile Top-44svh 3D + Bottom Controls | Desktop 8/4 Split */}
              <div className="grid gap-4 lg:grid-cols-12">
                <div className="relative h-[44svh] min-h-[300px] overflow-hidden rounded-2xl border border-white/15 bg-[#0b0c10] lg:col-span-8 lg:h-[640px]">
                  <Suspense
                    fallback={
                      <div className="flex h-full items-center justify-center font-mono text-xs text-white/60">
                        Loading 3D Spatial Lab...
                      </div>
                    }
                  >
                    <CanvasRoot fallback={<Accessible2DView />} />
                  </Suspense>

                  {profile.semesters.length === 0 ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0b0c10]/70 p-6 text-center backdrop-blur-[2px]">
                      <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#f6d400]">
                        3D Lab Ready
                      </div>
                      <p className="mt-1 max-w-sm text-sm text-white/80">
                        Upload your VTU result PDF/HTML or enter marks manually to visualize your SGPA pillars &amp; placement cutoffs.
                      </p>
                      <button
                        type="button"
                        onClick={() => setIngestOpen(true)}
                        className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#f6d400] px-4 py-2 text-xs font-extrabold text-[#0d0d0d]"
                      >
                        <FileUp className="h-4 w-4" />
                        Add Marks Now
                      </button>
                    </div>
                  ) : (
                    <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-white/10 bg-[#0d0d0d]/80 px-2.5 py-1 font-mono text-[10px] text-white/60 backdrop-blur">
                      Drag to orbit · Scroll/pinch to zoom · Tap pillars or prisms
                    </div>
                  )}
                </div>

                <div className="lg:col-span-4 lg:max-h-[640px] lg:overflow-y-auto lg:pr-1">
                  <SimulatorPanel />
                </div>
              </div>
            </div>
          )}
        </section>

        <MoltenLiquidGrid onSelectSubject={jumpToLab} />
      </main>

      {/* Footer */}
      <footer className="relative overflow-hidden bg-[#0d0d0d] px-4 py-14 text-[#f6d400] sm:px-8 sm:py-20">
        <div className="relative z-10 mx-auto max-w-6xl">
          <div className="font-extrabold leading-[0.88] tracking-[-0.04em] text-[clamp(40px,9vw,120px)]">
            Stay unlocked.
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/75">
            <div className="inline-flex items-center gap-2 font-mono">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              100% Local IndexedDB · Zero USN/Marks Tracking · {scheme.label}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportBackup}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 font-mono text-xs text-white hover:border-[#f6d400]"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 font-mono text-xs text-white hover:border-[#f6d400]"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Summary
              </button>
              <button
                type="button"
                onClick={() => void resetAllData()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-3 py-1.5 font-mono text-xs text-rose-300 hover:bg-rose-500/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Local Data
              </button>
            </div>
          </div>
        </div>
      </footer>

      <IngestModal />
    </div>
  )
}

export default App
