import { useMemo } from 'react'
import { AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react'
import { getSchemeOrDefault } from '@/data/schemes'
import { resolveGrade } from '@/engine/grading'
import { applySimulation } from '@/engine/scenarioDiff'
import { useAcademicStore } from '@/store/useAcademicStore'

export function SubjectInspector() {
  const {
    profile,
    simulation,
    activeSemesterNumber,
    selectedCourseId,
    setCieAdjustment,
    setSeeAdjustment,
    setRevaluationOverride,
    toggleSimulatedCleared,
    selectCourse,
  } = useAcademicStore()

  const scheme = getSchemeOrDefault(profile.schemeId)
  const simProfile = useMemo(
    () => applySimulation(profile, simulation, scheme),
    [profile, simulation, scheme]
  )

  const baseSem =
    profile.semesters.find((s) => s.semesterNumber === activeSemesterNumber) ??
    profile.semesters[0]
  const simSem =
    simProfile.semesters.find((s) => s.semesterNumber === activeSemesterNumber) ??
    simProfile.semesters[0]

  const baseCourse =
    baseSem?.courses.find((c) => c.id === selectedCourseId) ?? baseSem?.courses[0]
  const simCourse =
    simSem?.courses.find((c) => c.id === baseCourse?.id) ?? simSem?.courses[0]

  if (!baseCourse || !simCourse) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#141417] p-4 text-xs text-white/60">
        No courses in this semester yet. Click Import / Marks to add subjects.
      </div>
    )
  }

  const def = scheme.subjects[baseCourse.subjectCode.toUpperCase()]
  const maxCie = baseCourse.maxCie ?? def?.maxCie ?? scheme.defaultMaxCie
  const maxSee = baseCourse.maxSee ?? def?.maxSee ?? scheme.defaultMaxSee

  const baseGrade = resolveGrade(baseCourse, scheme)
  const simGrade = resolveGrade(simCourse, scheme)
  const isCleared = simulation.simulatedClearedCourseIds.includes(baseCourse.id)

  const currentCie =
    simulation.cieAdjustments[baseCourse.id] ??
    baseCourse.cieMarks ??
    Math.round(simGrade.effectiveTotal / 2)
  const currentSee =
    simulation.seeAdjustments[baseCourse.id] ??
    baseCourse.seeMarks ??
    Math.max(0, simGrade.effectiveTotal - currentCie)

  const minCieReq = Math.ceil((scheme.passingRules.minCiePercent / 100) * maxCie)
  const minSeeReq = Math.ceil((scheme.passingRules.minSeePercent / 100) * maxSee)

  const failDetail =
    simGrade.failureReason === 'CIE_FAIL'
      ? `Failed CIE: ${currentCie}/${maxCie} (need min ${minCieReq})`
      : simGrade.failureReason === 'SEE_FAIL'
      ? `Failed SEE: ${currentSee}/${maxSee} (need min ${minSeeReq})`
      : simGrade.failureReason === 'AGGREGATE_FAIL'
      ? `Total ${simGrade.effectiveTotal}/100 (need min ${scheme.passingRules.minAggregatePercent})`
      : `Fail (${simGrade.failureReason ?? 'AGGREGATE'})`

  const seeForTarget = (targetTotal: number) => {
    const needed = Math.max(minSeeReq, targetTotal - currentCie)
    if (needed > maxSee) return 'N/A'
    return `${needed}/${maxSee}`
  }

  return (
    <div className="space-y-3 rounded-xl border border-white/10 bg-[#141417] p-3.5">
      {/* Subject Selector Pills */}
      <div className="flex flex-wrap gap-1.5">
        {baseSem.courses.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => selectCourse(c.id)}
            className={`rounded-md px-2 py-1 font-mono text-[11px] font-semibold transition ${
              c.id === baseCourse.id
                ? 'bg-[#f6d400] text-[#0d0d0d]'
                : 'border border-white/10 bg-white/5 text-white/70 hover:text-white'
            }`}
          >
            {c.subjectCode}
          </button>
        ))}
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-t border-white/10 pt-3">
        <div>
          <div className="font-mono text-xs font-bold text-[#f6d400]">
            {baseCourse.subjectCode} · {baseCourse.credits} Credits
          </div>
          <div className="text-sm font-semibold text-white">
            {baseCourse.subjectTitle || baseCourse.subjectCode}
          </div>
        </div>
        <div className="text-right font-mono tabular-nums">
          <div className="text-lg font-extrabold text-white">
            {simGrade.gradeLetter}{' '}
            <span className="text-xs text-white/60">({simGrade.effectiveTotal})</span>
          </div>
          {baseGrade.gradeLetter !== simGrade.gradeLetter && (
            <div className="text-[11px] text-amber-300">
              was {baseGrade.gradeLetter} ({baseGrade.effectiveTotal})
            </div>
          )}
        </div>
      </div>

      {/* Component Passing / Boundary Alert */}
      {!simGrade.isPass ? (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            {failDetail}
          </span>
          <button
            type="button"
            onClick={() => toggleSimulatedCleared(baseCourse.id)}
            className="rounded-md bg-rose-500 px-2.5 py-1 font-mono text-[11px] font-bold text-white"
          >
            {isCleared ? 'Undo Clear' : 'Simulate Clear'}
          </button>
        </div>
      ) : simGrade.marksToNextGrade !== null && simGrade.marksToNextGrade <= 5 ? (
        <div className="flex items-center justify-between rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-2 font-mono text-xs text-amber-200">
          <span>
            +{simGrade.marksToNextGrade} marks unlocks{' '}
            <strong>{simGrade.nextGradeLetter}</strong> ({simGrade.nextGradePoints} GP)
          </span>
          {maxSee > 0 && (
            <button
              type="button"
              onClick={() =>
                setSeeAdjustment(
                  baseCourse.id,
                  Math.min(maxSee, currentSee + (simGrade.marksToNextGrade ?? 0))
                )
              }
              className="rounded bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-[#0d0d0d]"
            >
              Snap +{simGrade.marksToNextGrade}
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Passing all CIE/SEE/Aggregate thresholds
        </div>
      )}

      {/* CIE Slider */}
      <div>
        <div className="flex justify-between font-mono text-xs text-white/80">
          <span>CIE · Internals (min {Math.ceil((scheme.passingRules.minCiePercent / 100) * maxCie)})</span>
          <span className="tabular-nums font-bold">
            {currentCie}/{maxCie}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={maxCie}
          value={currentCie}
          onChange={(e) => setCieAdjustment(baseCourse.id, Number(e.target.value))}
          className="mt-1.5 h-2 w-full cursor-pointer accent-[#f6d400]"
        />
      </div>

      {/* SEE Slider (if course has SEE) */}
      {maxSee > 0 && (
        <div>
          <div className="flex justify-between font-mono text-xs text-white/80">
            <span>SEE · External (min {Math.ceil((scheme.passingRules.minSeePercent / 100) * maxSee)})</span>
            <span className="tabular-nums font-bold">
              {currentSee}/{maxSee}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={maxSee}
            value={currentSee}
            onChange={(e) => setSeeAdjustment(baseCourse.id, Number(e.target.value))}
            className="mt-1.5 h-2 w-full cursor-pointer accent-[#f6d400]"
          />
        </div>
      )}

      {/* Pre-Exam SEE Target Cheat-Sheet */}
      {maxSee > 0 && (
        <div className="rounded-lg border border-white/10 bg-[#0d0d0d] px-2.5 py-2 font-mono text-[10px] text-white/75">
          <span className="font-bold text-[#f6d400]">SEE Targets (at {currentCie} CIE):</span>{' '}
          Pass <strong className="text-white">{seeForTarget(40)}</strong> · A{' '}
          <strong className="text-white">{seeForTarget(70)}</strong> · A+{' '}
          <strong className="text-white">{seeForTarget(80)}</strong> · O{' '}
          <strong className="text-white">{seeForTarget(90)}</strong>
        </div>
      )}

      {/* Revaluation Total Override */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <label className="font-mono text-[11px] text-white/65">
          Reval Total Override:
        </label>
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            min={0}
            max={100}
            placeholder={String(simGrade.effectiveTotal)}
            value={simulation.revaluationOverrides[baseCourse.id] ?? ''}
            onChange={(e) =>
              setRevaluationOverride(
                baseCourse.id,
                e.target.value === '' ? undefined : Number(e.target.value)
              )
            }
            className="w-16 rounded-md border border-white/15 bg-[#0d0d0d] px-2 py-1 font-mono text-xs tabular-nums text-white"
          />
          {(simulation.seeAdjustments[baseCourse.id] !== undefined ||
            simulation.cieAdjustments[baseCourse.id] !== undefined ||
            simulation.revaluationOverrides[baseCourse.id] !== undefined) && (
            <button
              type="button"
              onClick={() => {
                setCieAdjustment(baseCourse.id, undefined)
                setSeeAdjustment(baseCourse.id, undefined)
                setRevaluationOverride(baseCourse.id, undefined)
              }}
              title="Reset subject simulation"
              className="rounded-md border border-white/15 p-1 text-white/70 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
