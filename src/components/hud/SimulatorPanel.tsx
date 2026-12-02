import { useMemo, useState } from 'react'
import { Check, Flame, Plus, RotateCcw, Target, Trash2, Trophy } from 'lucide-react'
import { getSchemeOrDefault } from '@/data/schemes'
import { calculateCumulativeCgpa } from '@/engine/gpaCalculator'
import { computeScenarioDiff, rankRevaluationRoi } from '@/engine/scenarioDiff'
import { solveRequiredSgpa } from '@/engine/targetSolver'
import { useAcademicStore } from '@/store/useAcademicStore'
import { SubjectInspector } from './SubjectInspector'

export function SimulatorPanel() {
  const {
    profile,
    simulation,
    activeSemesterNumber,
    setActiveSemester,
    setTargetCgpa,
    setRemainingCredits,
    setSeeAdjustment,
    selectCourse,
    setCameraMode,
    addCustomCutoff,
    removeCustomCutoff,
    commitSimulationToProfile,
    resetSimulation,
  } = useAcademicStore()

  const hasPendingMarkSim =
    Object.keys(simulation.seeAdjustments).length > 0 ||
    Object.keys(simulation.cieAdjustments).length > 0 ||
    Object.keys(simulation.revaluationOverrides).length > 0 ||
    simulation.simulatedClearedCourseIds.length > 0

  const [cutoffLabel, setCutoffLabel] = useState('')
  const [cutoffCgpa, setCutoffCgpa] = useState('7.0')

  const scheme = getSchemeOrDefault(profile.schemeId)

  const baseCalc = useMemo(
    () =>
      calculateCumulativeCgpa(profile.semesters, scheme, {
        isLateralEntry: profile.isLateralEntry,
      }),
    [profile, scheme]
  )

  const diff = useMemo(
    () => computeScenarioDiff(profile, simulation, scheme),
    [profile, simulation, scheme]
  )

  const solver = useMemo(
    () =>
      solveRequiredSgpa(
        diff.simulatedCgpa,
        baseCalc.totalRegisteredCredits,
        simulation.targetCgpa,
        simulation.remainingCredits
      ),
    [
      diff.simulatedCgpa,
      baseCalc.totalRegisteredCredits,
      simulation.targetCgpa,
      simulation.remainingCredits,
    ]
  )

  const roiList = useMemo(
    () => rankRevaluationRoi(profile, scheme).slice(0, 4),
    [profile, scheme]
  )

  return (
    <div className="space-y-4 text-white">
      {/* Semester Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {profile.semesters.map((s) => (
            <button
              key={s.semesterNumber}
              type="button"
              onClick={() => setActiveSemester(s.semesterNumber)}
              className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold transition ${
                s.semesterNumber === activeSemesterNumber
                  ? 'bg-[#f6d400] text-[#0d0d0d]'
                  : 'border border-white/10 bg-[#141417] text-white/75 hover:text-white'
              }`}
            >
              S{s.semesterNumber}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {hasPendingMarkSim && (
            <button
              type="button"
              onClick={commitSimulationToProfile}
              title="Commit simulated marks to saved profile"
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 font-mono text-[11px] font-bold text-[#0d0d0d] transition hover:brightness-105"
            >
              <Check className="h-3 w-3" />
              Save Sim
            </button>
          )}
          <button
            type="button"
            onClick={resetSimulation}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 font-mono text-[11px] text-white/75 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Selected Subject Inspector */}
      <SubjectInspector />

      {/* Target CGPA Solver */}
      <div className="rounded-xl border border-white/10 bg-[#141417] p-3.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#f6d400]">
            <Target className="h-3.5 w-3.5" />
            Target CGPA Solver
          </span>
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
              solver.isAchievable
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-rose-500/20 text-rose-300'
            }`}
          >
            {solver.feasibilityTier}
          </span>
        </div>

        <div className="mt-3 space-y-2.5">
          <div>
            <div className="flex justify-between font-mono text-xs">
              <span className="text-white/75">Target CGPA</span>
              <span className="tabular-nums font-bold text-[#f6d400]">
                {simulation.targetCgpa.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={5.0}
              max={10.0}
              step={0.05}
              value={simulation.targetCgpa}
              onChange={(e) => setTargetCgpa(Number(e.target.value))}
              className="mt-1 h-2 w-full cursor-pointer accent-[#f6d400]"
            />
          </div>

          <div>
            <div className="flex justify-between font-mono text-xs">
              <span className="text-white/75">Remaining Credits</span>
              <span className="tabular-nums font-bold">
                {simulation.remainingCredits}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={2}
              value={simulation.remainingCredits}
              onChange={(e) => setRemainingCredits(Number(e.target.value))}
              className="mt-1 h-2 w-full cursor-pointer accent-[#f6d400]"
            />
          </div>
        </div>

        <p className="mt-2.5 rounded-lg bg-[#0d0d0d] px-3 py-2 font-mono text-xs text-white/85">
          {solver.message}
        </p>
      </div>

      {/* Revaluation ROI Optimizer */}
      <div className="rounded-xl border border-white/10 bg-[#141417] p-3.5">
        <div className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-amber-300">
          <Flame className="h-3.5 w-3.5" />
          Revaluation ROI Optimizer
        </div>
        <div className="mt-2.5 space-y-2">
          {roiList.length === 0 ? (
            <div className="text-xs text-white/55">All subjects at max grade!</div>
          ) : (
            roiList.map((item) => (
              <div
                key={item.courseId}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0d0d0d] px-2.5 py-2"
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold text-white">
                    {item.subjectCode}{' '}
                    <span className="text-amber-300">
                      +{item.marksNeeded} → {item.nextGrade}
                    </span>
                  </div>
                  <div className="truncate font-mono text-[11px] text-white/55">
                    +{item.projectedCgpaGain.toFixed(3)} CGPA · Sem {item.semesterNumber}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSemester(item.semesterNumber)
                    selectCourse(item.courseId)
                    setCameraMode('SIMULATOR')
                    // Apply quick +marks simulation on SEE if possible
                    const sem = profile.semesters.find(
                      (s) => s.semesterNumber === item.semesterNumber
                    )
                    const c = sem?.courses.find((x) => x.id === item.courseId)
                    if (c && c.seeMarks !== undefined) {
                      setSeeAdjustment(c.id, c.seeMarks + item.marksNeeded)
                    }
                  }}
                  className="shrink-0 rounded-md bg-[#f6d400] px-2.5 py-1 font-mono text-[11px] font-bold text-[#0d0d0d]"
                >
                  Test
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Placement Cutoffs Quick Matrix */}
      <div className="rounded-xl border border-white/10 bg-[#141417] p-3.5">
        <div className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-emerald-300">
          <Trophy className="h-3.5 w-3.5" />
          Placement Eligibility
        </div>
        <div className="mt-2.5 space-y-1.5">
          {diff.placementStatuses.map((st) => {
            const isCustom = st.rule.id.startsWith('custom-')
            return (
              <div
                key={st.rule.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-[#0d0d0d] px-2.5 py-1.5 font-mono text-xs"
              >
                <span className="truncate text-white/85">
                  {st.rule.minCgpa.toFixed(2)} · {st.rule.label}
                </span>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={
                      st.simulatedEligible ? 'text-emerald-400' : 'text-rose-400'
                    }
                  >
                    {st.flippedToUnlocked
                      ? 'UNLOCKED'
                      : st.simulatedEligible
                      ? 'ELIGIBLE'
                      : st.cgpaGap > 0
                      ? `-${st.cgpaGap.toFixed(2)}`
                      : 'BACKLOG'}
                  </span>
                  {isCustom && (
                    <button
                      type="button"
                      onClick={() => removeCustomCutoff(st.rule.id)}
                      aria-label={`Remove ${st.rule.label}`}
                      className="text-white/40 hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Add Custom Company Cutoff */}
        <div className="mt-2.5 flex gap-1.5">
          <input
            type="text"
            placeholder="Company (e.g. Bosch)"
            value={cutoffLabel}
            onChange={(e) => setCutoffLabel(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#0d0d0d] px-2 py-1.5 font-mono text-[11px] text-white"
          />
          <input
            type="number"
            step="0.1"
            min="4"
            max="10"
            value={cutoffCgpa}
            onChange={(e) => setCutoffCgpa(e.target.value)}
            aria-label="Custom Cutoff CGPA"
            className="w-16 rounded-lg border border-white/15 bg-[#0d0d0d] px-2 py-1.5 font-mono text-[11px] text-white"
          />
          <button
            type="button"
            onClick={() => {
              const val = Number(cutoffCgpa)
              if (!Number.isFinite(val)) return
              addCustomCutoff(cutoffLabel || 'Custom', val)
              setCutoffLabel('')
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-[#f6d400] px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#0d0d0d]"
          >
            <Plus className="h-3 w-3" />
            Add
          </button>
        </div>
      </div>
    </div>
  )
}
