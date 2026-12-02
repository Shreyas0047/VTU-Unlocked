import { ArrowDown, FileUp, Grid3X3 } from 'lucide-react'
import { classifyVtuDivision } from '@/engine/gpaCalculator'
import { useAcademicStore } from '@/store/useAcademicStore'

interface MoltenHeroProps {
  cgpa: number
  percentage: number
  activeBacklogs: number
  onJumpToLab: () => void
}

export function MoltenHero({
  cgpa,
  percentage,
  activeBacklogs,
  onJumpToLab,
}: MoltenHeroProps) {
  const { profile, setIngestOpen } = useAcademicStore()
  const hasData = profile.semesters.length > 0
  const isSingleSem = profile.semesters.length === 1
  const singleSemNum = profile.semesters[0]?.semesterNumber ?? 1
  const division = classifyVtuDivision(percentage, activeBacklogs)

  return (
    <section className="relative flex min-h-[74svh] flex-col justify-between overflow-hidden bg-[#f6d400] px-4 pb-10 pt-20 text-[#0d0d0d] sm:min-h-[78svh] sm:px-8 sm:pt-24">
      <div className="relative z-10 mx-auto w-full max-w-6xl">
        <div className="inline-flex items-center rounded-full border border-[#0d0d0d]/25 bg-[#0d0d0d]/5 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0d0d0d]/80">
          VTU 2018 – 2025 Schemes · Local-First
        </div>

        <h1 className="mt-4 flex flex-wrap items-baseline gap-x-3 leading-[0.88] tracking-[-0.055em]">
          <span className="font-extrabold text-[clamp(56px,14vw,176px)]">
            VTU
          </span>
          <span className="font-[family-name:var(--font-script)] text-[clamp(62px,15vw,190px)] font-bold text-[#0d0d0d]">
            unlocked
          </span>
        </h1>

        <p className="mt-4 max-w-xl text-base font-medium leading-snug text-[#0d0d0d]/85 sm:text-xl">
          Calculate SGPA &amp; CGPA across VTU schemes, simulate CIE/SEE &amp; revaluation
          scenarios in 3D, and verify placement eligibility.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setIngestOpen(true)}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#0d0d0d] px-5 py-2.5 text-sm font-bold text-[#f6d400] shadow-lg transition hover:scale-[1.02] active:scale-[0.98]"
          >
            <FileUp className="h-4 w-4" />
            Upload PDF / HTML / Marks
          </button>

          <button
            type="button"
            onClick={onJumpToLab}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full border-2 border-[#0d0d0d] bg-transparent px-5 py-2.5 text-sm font-bold text-[#0d0d0d] transition hover:bg-[#0d0d0d] hover:text-[#f6d400]"
          >
            <Grid3X3 className="h-4 w-4" />
            Open 3D Lab
            <ArrowDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom Live Telemetry Strip */}
      <div className="relative z-10 mx-auto mt-10 grid w-full max-w-6xl grid-cols-2 gap-3 rounded-2xl border border-[#0d0d0d]/20 bg-[#0d0d0d] p-4 text-white sm:grid-cols-4 sm:gap-6 sm:p-5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-white/55">
            Active USN
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold text-[#f6d400] sm:text-base">
            {profile.usn || 'NOT SET'}
          </div>
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-white/55">
            {isSingleSem ? `Sem ${singleSemNum} SGPA` : 'Cumulative CGPA'}
          </div>
          <div className="mt-0.5 font-mono text-xl font-extrabold tabular-nums text-white sm:text-2xl">
            {hasData ? cgpa.toFixed(2) : '--'}
          </div>
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-white/55">
            VTU Percentage
          </div>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-2 font-mono text-xl font-extrabold tabular-nums text-emerald-400 sm:text-2xl">
            <span>{hasData ? `${percentage.toFixed(1)}%` : '--'}</span>
            {hasData && (
              <span
                title={division.fullLabel}
                className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                  division.shortLabel === 'FCD'
                    ? 'bg-[#f6d400] text-[#0d0d0d]'
                    : division.shortLabel === 'PENDING'
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'bg-white/10 text-white/85'
                }`}
              >
                {division.shortLabel}
              </span>
            )}
          </div>
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-white/55">
            Active Backlogs
          </div>
          <div
            className={`mt-0.5 font-mono text-xl font-extrabold tabular-nums sm:text-2xl ${
              hasData && activeBacklogs > 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {hasData ? activeBacklogs : '--'}
          </div>
        </div>
      </div>
    </section>
  )
}
