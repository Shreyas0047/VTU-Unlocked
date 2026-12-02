import { useMemo } from 'react'
import { Download, Printer } from 'lucide-react'
import { getSchemeOrDefault } from '@/data/schemes'
import { resolveGrade } from '@/engine/grading'
import { calculateCumulativeCgpa, classifyVtuDivision } from '@/engine/gpaCalculator'
import { applySimulation, computeScenarioDiff } from '@/engine/scenarioDiff'
import { useAcademicStore } from '@/store/useAcademicStore'
import { SimulatorPanel } from '../hud/SimulatorPanel'

export function Accessible2DView() {
  const {
    profile,
    simulation,
    activeSemesterNumber,
    setActiveSemester,
    selectCourse,
  } = useAcademicStore()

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

  const activeSem =
    simProfile.semesters.find((s) => s.semesterNumber === activeSemesterNumber) ??
    simProfile.semesters[0]
  const division = classifyVtuDivision(simCalc.percentage, simCalc.activeBacklogs)

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `vtu-unlocked-${profile.usn || 'backup'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section
      aria-label="2D Accessible Academic Dashboard"
      className="mx-auto max-w-7xl px-4 py-8 text-white sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#141417] p-4">
        <div>
          <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#f6d400]">
            2D High-Contrast Accessible View
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2 font-mono text-2xl font-extrabold tabular-nums">
            <span>
              CGPA {simCalc.displayCgpa.toFixed(2)} · {simCalc.percentage.toFixed(1)}%
            </span>
            {simCalc.totalRegisteredCredits > 0 && (
              <span className="rounded-md bg-[#f6d400] px-2 py-0.5 text-xs font-bold text-[#0d0d0d]">
                {division.fullLabel}
              </span>
            )}
            {diff.cgpaDelta !== 0 && (
              <span className="text-sm text-amber-300">
                ({diff.cgpaDelta > 0 ? '+' : ''}
                {diff.cgpaDelta.toFixed(2)})
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportJson}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/20 bg-[#0d0d0d] px-3 py-2 text-xs font-semibold hover:border-[#f6d400]"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#f6d400] px-3 py-2 text-xs font-bold text-[#0d0d0d]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Report
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Semester Summary Bars */}
          <div className="rounded-2xl border border-white/15 bg-[#141417] p-4">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white/70">
              Semester Trajectory
            </h3>
            <div className="mt-3 space-y-2.5">
              {simCalc.semesterResults.map((sem) => (
                <button
                  key={sem.semesterNumber}
                  type="button"
                  onClick={() => setActiveSemester(sem.semesterNumber)}
                  className={`block w-full rounded-xl border p-2.5 text-left transition ${
                    sem.semesterNumber === activeSemesterNumber
                      ? 'border-[#f6d400] bg-[#0d0d0d]'
                      : 'border-white/10 bg-[#0d0d0d]/60'
                  }`}
                >
                  <div className="flex justify-between font-mono text-xs">
                    <span className="font-bold">
                      Semester {sem.semesterNumber} ({sem.earnedCredits}/
                      {sem.registeredCredits} Cr)
                    </span>
                    <span className="tabular-nums font-bold text-[#f6d400]">
                      {sem.displaySgpa.toFixed(2)} SGPA
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${
                        sem.activeBacklogs > 0 ? 'bg-rose-400' : 'bg-[#f6d400]'
                      }`}
                      style={{ width: `${Math.min(100, sem.displaySgpa * 10)}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Accessible Marks Table */}
          <div className="overflow-x-auto rounded-2xl border border-white/15 bg-[#141417] p-4">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white/70">
              Semester {activeSem?.semesterNumber ?? 1} Subjects
            </h3>
            <table className="mt-3 w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/15 font-mono text-white/60">
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Subject</th>
                  <th className="py-2 pr-3">Cr</th>
                  <th className="py-2 pr-3">Total</th>
                  <th className="py-2">Grade</th>
                </tr>
              </thead>
              <tbody>
                {(activeSem?.courses ?? []).map((c) => {
                  const g = resolveGrade(c, scheme)
                  return (
                    <tr
                      key={c.id}
                      onClick={() => selectCourse(c.id)}
                      className="cursor-pointer border-b border-white/10 hover:bg-white/5"
                    >
                      <td className="py-2.5 pr-3 font-mono font-bold text-[#f6d400]">
                        {c.subjectCode}
                      </td>
                      <td className="py-2.5 pr-3">{c.subjectTitle}</td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums">
                        {c.credits}
                      </td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums">
                        {g.effectiveTotal}
                      </td>
                      <td
                        className={`py-2.5 font-mono font-bold ${
                          g.isPass ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {g.gradeLetter}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5">
          <SimulatorPanel />
        </div>
      </div>
    </section>
  )
}
