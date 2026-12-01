import type { GradeBand, VtuSchemeConfig } from '@/schemas/vtuScheme.schema'
import type { CourseAttempt } from '@/types/academic'

export type GradeFailureReason =
  | 'ABSENT'
  | 'WITHHELD'
  | 'CIE_FAIL'
  | 'SEE_FAIL'
  | 'AGGREGATE_FAIL'

export interface ResolvedGrade {
  gradeLetter: string
  gradePoints: number
  isPass: boolean
  effectiveTotal: number
  failureReason?: GradeFailureReason
  marksToNextGrade: number | null
  nextGradeLetter: string | null
  nextGradePoints: number | null
}

function getEffectiveTotals(
  course: CourseAttempt,
  scheme: VtuSchemeConfig
): { total: number; cie: number | undefined; see: number | undefined; maxCie: number; maxSee: number } {
  const def = scheme.subjects[course.subjectCode.trim().toUpperCase()]
  const maxCie = course.maxCie ?? def?.maxCie ?? scheme.defaultMaxCie
  const maxSee = course.maxSee ?? def?.maxSee ?? scheme.defaultMaxSee

  if (course.revaluationMarks !== undefined) {
    const revTotal = Math.max(0, Math.min(100, Math.round(course.revaluationMarks)))
    return {
      total: revTotal,
      cie: course.cieMarks,
      see: course.cieMarks !== undefined ? Math.max(0, revTotal - course.cieMarks) : course.seeMarks,
      maxCie,
      maxSee,
    }
  }

  const cie = course.cieMarks
  const see = course.seeMarks
  const computedTotal =
    cie !== undefined && see !== undefined ? cie + see : course.totalMarks

  return {
    total: Math.max(0, Math.min(100, Math.round(computedTotal))),
    cie,
    see,
    maxCie,
    maxSee,
  }
}

function findBandForMarks(marks: number, scale: GradeBand[]): GradeBand {
  const clamped = Math.max(0, Math.min(100, Math.round(marks)))
  const match = scale.find((b) => clamped >= b.minMarks && clamped <= b.maxMarks)
  if (match) return match
  // Fallback to lowest band (F)
  return scale[scale.length - 1]
}

export function resolveGrade(
  course: CourseAttempt,
  scheme: VtuSchemeConfig
): ResolvedGrade {
  const { total, cie, see, maxCie, maxSee } = getEffectiveTotals(course, scheme)

  if (course.status === 'PENDING') {
    return {
      gradeLetter: '—',
      gradePoints: 0,
      isPass: true,
      effectiveTotal: 0,
      marksToNextGrade: null,
      nextGradeLetter: null,
      nextGradePoints: null,
    }
  }

  if (course.status === 'ABSENT' || course.status === 'WITHHELD') {
    const failBand = scheme.gradingScale.find((b) => !b.isPass) ?? {
      gradeLetter: 'F',
      gradePoints: 0,
      isPass: false,
      minMarks: 0,
      maxMarks: 39,
    }
    return {
      gradeLetter: course.status === 'ABSENT' ? 'AB' : 'WH',
      gradePoints: 0,
      isPass: false,
      effectiveTotal: total,
      failureReason: course.status,
      marksToNextGrade: null,
      nextGradeLetter: failBand.gradeLetter,
      nextGradePoints: null,
    }
  }

  // Component-level passing checks
  if (cie !== undefined && maxCie > 0) {
    const ciePct = (cie / maxCie) * 100
    if (ciePct < scheme.passingRules.minCiePercent) {
      return {
        gradeLetter: 'F',
        gradePoints: 0,
        isPass: false,
        effectiveTotal: total,
        failureReason: 'CIE_FAIL',
        marksToNextGrade: Math.ceil((scheme.passingRules.minCiePercent / 100) * maxCie - cie),
        nextGradeLetter: 'P',
        nextGradePoints: 4,
      }
    }
  }

  if (see !== undefined && maxSee > 0) {
    const seePct = (see / maxSee) * 100
    if (seePct < scheme.passingRules.minSeePercent) {
      return {
        gradeLetter: 'F',
        gradePoints: 0,
        isPass: false,
        effectiveTotal: total,
        failureReason: 'SEE_FAIL',
        marksToNextGrade: Math.ceil((scheme.passingRules.minSeePercent / 100) * maxSee - see),
        nextGradeLetter: 'P',
        nextGradePoints: 4,
      }
    }
  }

  if (total < scheme.passingRules.minAggregatePercent) {
    const minPassBand = [...scheme.gradingScale]
      .filter((b) => b.isPass)
      .sort((a, b) => a.minMarks - b.minMarks)[0]
    return {
      gradeLetter: 'F',
      gradePoints: 0,
      isPass: false,
      effectiveTotal: total,
      failureReason: 'AGGREGATE_FAIL',
      marksToNextGrade: (minPassBand?.minMarks ?? 40) - total,
      nextGradeLetter: minPassBand?.gradeLetter ?? 'P',
      nextGradePoints: minPassBand?.gradePoints ?? 4,
    }
  }

  const band = findBandForMarks(total, scheme.gradingScale)
  const higherBands = [...scheme.gradingScale]
    .filter((b) => b.gradePoints > band.gradePoints)
    .sort((a, b) => a.minMarks - b.minMarks)
  const nextBand = higherBands[0] ?? null

  return {
    gradeLetter: band.gradeLetter,
    gradePoints: band.gradePoints,
    isPass: band.isPass,
    effectiveTotal: total,
    marksToNextGrade: nextBand ? Math.max(1, nextBand.minMarks - total) : null,
    nextGradeLetter: nextBand?.gradeLetter ?? null,
    nextGradePoints: nextBand?.gradePoints ?? null,
  }
}
