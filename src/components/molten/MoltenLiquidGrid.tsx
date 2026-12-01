import { useMemo, useState } from 'react'
import { getSchemeOrDefault } from '@/data/schemes'
import { resolveGrade } from '@/engine/grading'
import { applySimulation } from '@/engine/scenarioDiff'
import { useAcademicStore } from '@/store/useAcademicStore'

interface MoltenLiquidGridProps {
  onSelectSubject: () => void
}

export function MoltenLiquidGrid({ onSelectSubject }: MoltenLiquidGridProps) {
  const {
    profile,
    simulation,
    activeSemesterNumber,
    selectedCourseId,
    selectCourse,
    setCameraMode,
    setIngestOpen,
  } = useAcademicStore()

  const [revealedId, setRevealedId] = useState<string | null>(null)

  const scheme = getSchemeOrDefault(profile.schemeId)
  const simProfile = useMemo(
    () => applySimulation(profile, simulation, scheme),
    [profile, simulation, scheme]
  )

  const activeSem =
    simProfile.semesters.find((s) => s.semesterNumber === activeSemesterNumber) ??
    simProfile.semesters[0]
  const courses = activeSem?.courses ?? []

  return (
    <section className="relative overflow-hidden bg-[#f6d400] px-4 py-12 text-[#0d0d0d] sm:px-8 sm:py-16">

      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#0d0d0d]/70">
              Semester {activeSem?.semesterNumber ?? 1} · Subject Pulse Grid
            </div>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Tap any card to inspect in 3D
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Comfortable Pass
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              1–3 Marks to Next Grade
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              Backlog / Fail
            </span>
          </div>
        </div>

        {courses.length === 0 ? (
          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border-2 border-dashed border-[#0d0d0d]/25 bg-[#0d0d0d]/5 p-6 sm:flex-row sm:items-center">
            <div>
              <div className="text-base font-bold">No marks loaded yet</div>
              <div className="text-sm text-[#0d0d0d]/70">
                Upload your VTU result PDF/HTML or add subjects manually to populate the grid.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIngestOpen(true)}
              className="rounded-xl bg-[#0d0d0d] px-4 py-2.5 text-xs font-bold text-[#f6d400]"
            >
              Add Marks Now
            </button>
          </div>
        ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {courses.map((course) => {
            const grade = resolveGrade(course, scheme)
            const isNear =
              grade.isPass &&
              grade.marksToNextGrade !== null &&
              grade.marksToNextGrade <= 3
            const isSelected = course.id === selectedCourseId
            const isRevealed = revealedId === course.id || isSelected

            const tileBg = !grade.isPass
              ? 'bg-rose-500 text-white'
              : isNear
              ? 'bg-amber-400 text-[#0d0d0d]'
              : 'bg-emerald-400 text-[#0d0d0d]'

            return (
              <button
                key={course.id}
                type="button"
                onMouseEnter={() => setRevealedId(course.id)}
                onMouseLeave={() => setRevealedId(null)}
                onClick={() => {
                  selectCourse(course.id)
                  setCameraMode('SIMULATOR')
                  onSelectSubject()
                }}
                className={`group relative flex min-h-[136px] flex-col justify-between rounded-2xl border-2 p-4 text-left transition ${
                  isSelected
                    ? 'border-[#0d0d0d] ring-2 ring-[#0d0d0d] ring-offset-2 ring-offset-[#f6d400]'
                    : 'border-[#0d0d0d]/20'
                } ${isRevealed ? tileBg : 'bg-[#0d0d0d] text-white'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-xs font-bold tracking-tight">
                    {course.subjectCode}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-xs font-extrabold ${
                      isRevealed
                        ? 'bg-[#0d0d0d] text-[#f6d400]'
                        : 'bg-white/10 text-white'
                    }`}
                  >
                    {grade.gradeLetter}
                  </span>
                </div>

                <div className="mt-2 line-clamp-2 text-xs font-semibold leading-snug opacity-90">
                  {course.subjectTitle || course.subjectCode}
                </div>

                <div className="mt-3 flex items-center justify-between font-mono text-[11px] font-bold tabular-nums">
                  <span>
                    {grade.effectiveTotal}/100 · {course.credits}Cr
                  </span>
                  {isNear && (
                    <span className="rounded bg-[#0d0d0d] px-1.5 py-0.5 text-[10px] text-amber-300">
                      +{grade.marksToNextGrade}→{grade.nextGradeLetter}
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>
        )}
      </div>
    </section>
  )
}
