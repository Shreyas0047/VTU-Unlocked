import type { PlacementCutoffRule, VtuSchemeConfig } from '@/schemas/vtuScheme.schema'
import type {
  CourseAttempt,
  SimulationState,
  StudentAcademicProfile,
} from '@/types/academic'
import { resolveGrade } from './grading'
import { calculateCumulativeCgpa } from './gpaCalculator'

export interface RevaluationRoiItem {
  courseId: string
  semesterNumber: number
  subjectCode: string
  subjectTitle: string
  credits: number
  currentMarks: number
  currentGrade: string
  nextGrade: string
  marksNeeded: number
  projectedCgpaGain: number
  gainPerMark: number
}

export interface GradeCrossing {
  courseId: string
  subjectCode: string
  fromGrade: string
  toGrade: string
  fromPoints: number
  toPoints: number
}

export interface PlacementCutoffStatus {
  rule: PlacementCutoffRule
  baselineEligible: boolean
  simulatedEligible: boolean
  flippedToUnlocked: boolean
  cgpaGap: number
}

export interface ScenarioDiffResult {
  baselineCgpa: number
  simulatedCgpa: number
  cgpaDelta: number
  baselinePercentage: number
  simulatedPercentage: number
  percentageDelta: number
  baselineBacklogs: number
  simulatedBacklogs: number
  semesterDeltas: {
    semesterNumber: number
    baselineSgpa: number
    simulatedSgpa: number
    delta: number
  }[]
  gradeCrossings: GradeCrossing[]
  newlyClearedCourseIds: string[]
  placementStatuses: PlacementCutoffStatus[]
}

export function applySimulation(
  profile: StudentAcademicProfile,
  simulation: SimulationState,
  scheme: VtuSchemeConfig
): StudentAcademicProfile {
  const clearedSet = new Set(simulation.simulatedClearedCourseIds)

  const semesters = profile.semesters.map((sem) => ({
    ...sem,
    courses: sem.courses.map((course): CourseAttempt => {
      const def = scheme.subjects[course.subjectCode.trim().toUpperCase()]
      const maxCie = course.maxCie ?? def?.maxCie ?? scheme.defaultMaxCie
      const maxSee = course.maxSee ?? def?.maxSee ?? scheme.defaultMaxSee

      const hasCieAdj = simulation.cieAdjustments[course.id] !== undefined
      const hasSeeAdj = simulation.seeAdjustments[course.id] !== undefined
      const hasRev = simulation.revaluationOverrides[course.id] !== undefined
      const isSimCleared = clearedSet.has(course.id)

      const nextCie = hasCieAdj
        ? Math.max(0, Math.min(maxCie, simulation.cieAdjustments[course.id]))
        : course.cieMarks
      const nextSee = hasSeeAdj
        ? Math.max(0, Math.min(maxSee, simulation.seeAdjustments[course.id]))
        : course.seeMarks

      let nextTotal =
        nextCie !== undefined && nextSee !== undefined
          ? nextCie + nextSee
          : course.totalMarks

      if (hasRev) {
        nextTotal = Math.max(
          0,
          Math.min(100, simulation.revaluationOverrides[course.id])
        )
      }

      if (isSimCleared) {
        const minCie = Math.ceil((scheme.passingRules.minCiePercent / 100) * maxCie)
        const minSee = Math.ceil((scheme.passingRules.minSeePercent / 100) * maxSee)
        const bumpedCie = nextCie !== undefined ? Math.max(nextCie, minCie) : minCie
        const bumpedSee =
          maxSee > 0
            ? nextSee !== undefined
              ? Math.max(nextSee, minSee)
              : minSee
            : 0
        const minTotal = Math.max(40, bumpedCie + bumpedSee)
        return {
          ...course,
          cieMarks: bumpedCie,
          seeMarks: maxSee > 0 ? bumpedSee : course.seeMarks,
          totalMarks: Math.max(nextTotal, minTotal),
          status: 'PASS',
        }
      }

      return {
        ...course,
        cieMarks: nextCie,
        seeMarks: nextSee,
        totalMarks: nextTotal,
        revaluationMarks: hasRev
          ? simulation.revaluationOverrides[course.id]
          : course.revaluationMarks,
      }
    }),
  }))

  return {
    ...profile,
    semesters,
  }
}

export function rankRevaluationRoi(
  profile: StudentAcademicProfile,
  scheme: VtuSchemeConfig
): RevaluationRoiItem[] {
  const baseline = calculateCumulativeCgpa(profile.semesters, scheme, {
    isLateralEntry: profile.isLateralEntry,
  })
  if (baseline.totalRegisteredCredits <= 0) return []

  const items: RevaluationRoiItem[] = []

  for (const sem of profile.semesters) {
    if (profile.isLateralEntry && sem.semesterNumber <= 2) continue

    for (const course of sem.courses) {
      if (course.credits <= 0 || course.isAudit || course.status === 'PENDING') continue
      const grade = resolveGrade(course, scheme)
      if (
        grade.marksToNextGrade === null ||
        grade.marksToNextGrade <= 0 ||
        grade.nextGradePoints === null ||
        !grade.nextGradeLetter
      ) {
        continue
      }

      const gpDelta = grade.nextGradePoints - grade.gradePoints
      const projectedCgpaGain =
        Math.round(
          ((course.credits * gpDelta) / baseline.totalRegisteredCredits) * 1000
        ) / 1000
      const gainPerMark =
        Math.round((projectedCgpaGain / grade.marksToNextGrade) * 10000) / 10000

      items.push({
        courseId: course.id,
        semesterNumber: sem.semesterNumber,
        subjectCode: course.subjectCode,
        subjectTitle:
          course.subjectTitle ??
          scheme.subjects[course.subjectCode.toUpperCase()]?.title ??
          course.subjectCode,
        credits: course.credits,
        currentMarks: grade.effectiveTotal,
        currentGrade: grade.gradeLetter,
        nextGrade: grade.nextGradeLetter,
        marksNeeded: grade.marksToNextGrade,
        projectedCgpaGain,
        gainPerMark,
      })
    }
  }

  return items.sort((a, b) => b.gainPerMark - a.gainPerMark)
}

export function computeScenarioDiff(
  baselineProfile: StudentAcademicProfile,
  simulation: SimulationState,
  scheme: VtuSchemeConfig
): ScenarioDiffResult {
  const simulatedProfile = applySimulation(baselineProfile, simulation, scheme)

  const base = calculateCumulativeCgpa(baselineProfile.semesters, scheme, {
    isLateralEntry: baselineProfile.isLateralEntry,
  })
  const sim = calculateCumulativeCgpa(simulatedProfile.semesters, scheme, {
    isLateralEntry: simulatedProfile.isLateralEntry,
  })

  const semesterDeltas = base.semesterResults.map((bSem) => {
    const sSem = sim.semesterResults.find(
      (s) => s.semesterNumber === bSem.semesterNumber
    )
    const simSgpa = sSem?.displaySgpa ?? bSem.displaySgpa
    return {
      semesterNumber: bSem.semesterNumber,
      baselineSgpa: bSem.displaySgpa,
      simulatedSgpa: simSgpa,
      delta: Math.round((simSgpa - bSem.displaySgpa) * 100) / 100,
    }
  })

  const gradeCrossings: GradeCrossing[] = []
  const newlyClearedCourseIds: string[] = []

  for (let sIdx = 0; sIdx < baselineProfile.semesters.length; sIdx++) {
    const bSem = baselineProfile.semesters[sIdx]
    const sSem = simulatedProfile.semesters[sIdx]
    if (!sSem) continue

    for (let cIdx = 0; cIdx < bSem.courses.length; cIdx++) {
      const bCourse = bSem.courses[cIdx]
      const sCourse = sSem.courses[cIdx]
      if (!sCourse) continue

      const bGrade = resolveGrade(bCourse, scheme)
      const sGrade = resolveGrade(sCourse, scheme)

      if (bGrade.gradeLetter !== sGrade.gradeLetter) {
        gradeCrossings.push({
          courseId: bCourse.id,
          subjectCode: bCourse.subjectCode,
          fromGrade: bGrade.gradeLetter,
          toGrade: sGrade.gradeLetter,
          fromPoints: bGrade.gradePoints,
          toPoints: sGrade.gradePoints,
        })
      }

      if (!bGrade.isPass && sGrade.isPass) {
        newlyClearedCourseIds.push(bCourse.id)
      }
    }
  }

  const allCutoffs: PlacementCutoffRule[] = [
    ...scheme.placementCutoffs,
    ...(simulation.customCutoffs ?? []).map((c) => ({
      id: c.id,
      label: c.label,
      minCgpa: c.minCgpa,
      maxActiveBacklogs: 0,
      allowBacklogHistory: true,
    })),
  ]

  const placementStatuses: PlacementCutoffStatus[] = allCutoffs.map(
    (rule) => {
      const baseHistoryOk = rule.allowBacklogHistory || !base.hasBacklogHistory
      const simHistoryOk = rule.allowBacklogHistory || !sim.hasBacklogHistory
      const baselineEligible =
        base.displayCgpa >= rule.minCgpa &&
        base.activeBacklogs <= rule.maxActiveBacklogs &&
        baseHistoryOk
      const simulatedEligible =
        sim.displayCgpa >= rule.minCgpa &&
        sim.activeBacklogs <= rule.maxActiveBacklogs &&
        simHistoryOk

      return {
        rule,
        baselineEligible,
        simulatedEligible,
        flippedToUnlocked: !baselineEligible && simulatedEligible,
        cgpaGap: Math.round((rule.minCgpa - sim.displayCgpa) * 100) / 100,
      }
    }
  )

  return {
    baselineCgpa: base.displayCgpa,
    simulatedCgpa: sim.displayCgpa,
    cgpaDelta: Math.round((sim.displayCgpa - base.displayCgpa) * 100) / 100,
    baselinePercentage: base.percentage,
    simulatedPercentage: sim.percentage,
    percentageDelta: Math.round((sim.percentage - base.percentage) * 100) / 100,
    baselineBacklogs: base.activeBacklogs,
    simulatedBacklogs: sim.activeBacklogs,
    semesterDeltas,
    gradeCrossings,
    newlyClearedCourseIds,
    placementStatuses,
  }
}
