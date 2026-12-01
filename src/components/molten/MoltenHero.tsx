import { ArrowDown, FileUp, Grid3X3, Sparkles } from 'lucide-react'
import { DEMO_PERSONAS } from '@/data/demoPersonas'
import { useAcademicStore } from '@/store/useAcademicStore'
import { InkCanvas } from './InkCanvas'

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
  const {
    profile,
    reducedMotion,
    loadDemoPersona,
    setIngestOpen,
  } = useAcademicStore()

  return (
    <section className="relative flex min-h-[78svh] flex-col justify-between overflow-hidden bg-[#f6d400] px-4 pb-10 pt-20 text-[#0d0d0d] sm:min-h-[82svh] sm:px-8 sm:pt-24">
      <InkCanvas mode="hero" color={[0.05, 0.05, 0.05]} reducedMotion={reducedMotion} />

      {/* Wordmark */}
      <div className="relative z-10 mx-auto w-full max-w-6xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#0d0d0d]/20 bg-[#0d0d0d]/5 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0d0d0d]/80">
          <Sparkles className="h-3.5 w-3.5" />
          100% Local · VTU 2018 / 2021 / 2022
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
          See if you&apos;re cooked, or 2 marks from A+. Interactive 3D SGPA landscape,
          revaluation ROI optimizer, and placement cutoff explorer.
        </p>

        {/* Primary Action Bar */}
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

        {/* 1-Click Sample Personas */}
        <div className="mt-7">
          <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0d0d0d]/65">
            Instant Demo Profiles
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {DEMO_PERSONAS.map((persona) => {
              const isCurrent = profile.usn === persona.profile.usn
              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => loadDemoPersona(persona.id)}
                  className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-left transition ${
                    isCurrent
                      ? 'border-[#0d0d0d] bg-[#0d0d0d] text-[#f6d400]'
                      : 'border-[#0d0d0d]/25 bg-[#0d0d0d]/5 text-[#0d0d0d] hover:bg-[#0d0d0d]/10'
                  }`}
                >
                  <div className="font-mono text-xs font-bold">{persona.label}</div>
                  <div
                    className={`text-[11px] ${
                      isCurrent ? 'text-[#f6d400]/80' : 'text-[#0d0d0d]/70'
                    }`}
                  >
                    {persona.subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Bottom Live Telemetry Strip */}
      <div className="relative z-10 mx-auto mt-10 grid w-full max-w-6xl grid-cols-2 gap-3 rounded-2xl border border-[#0d0d0d]/20 bg-[#0d0d0d] p-4 text-white sm:grid-cols-4 sm:gap-6 sm:p-5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-white/55">
            Active USN
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold text-[#f6d400] sm:text-base">
            {profile.usn || 'CUSTOM'}
          </div>
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-white/55">
            Cumulative CGPA
          </div>
          <div className="mt-0.5 font-mono text-xl font-extrabold tabular-nums text-white sm:text-2xl">
            {cgpa.toFixed(2)}
          </div>
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-white/55">
            VTU Percentage
          </div>
          <div className="mt-0.5 font-mono text-xl font-extrabold tabular-nums text-emerald-400 sm:text-2xl">
            {percentage.toFixed(1)}%
          </div>
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-white/55">
            Active Backlogs
          </div>
          <div
            className={`mt-0.5 font-mono text-xl font-extrabold tabular-nums sm:text-2xl ${
              activeBacklogs > 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {activeBacklogs}
          </div>
        </div>
      </div>
    </section>
  )
}
