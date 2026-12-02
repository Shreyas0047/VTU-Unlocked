import type { VtuSchemeConfig } from '@/schemas/vtuScheme.schema'
import type { CourseAttempt, SemesterRecord } from '@/types/academic'
import { resolveGrade } from './grading'

export interface SemesterSgpaResult {
  semesterNumber: number
  sgpa: number
  displaySgpa: number
  registeredCredits: number
  earnedCredits: number
  totalGradePoints: number
  activeBacklogs: number
}

export interface CumulativeCgpaResult {
  cgpa: number
  displayCgpa: number
  percentage: number
  totalRegisteredCredits: number
  totalEarnedCredits: number
  totalGradePoints: number
  activeBacklogs: number
  hasBacklogHistory: boolean
  semesterResults: SemesterSgpaResult[]
}

function isGradedCourse(course: CourseAttempt, scheme: VtuSchemeConfig): boolean {
  if (course.status === 'PENDING') return false
  const def = scheme.subjects[course.subjectCode.trim().toUpperCase()]
  if (course.isAudit || def?.category === 'AUDIT') return false
  const credits = course.credits ?? def?.credits ?? 0
  return credits > 0
}

export function calculateSemesterSgpa(
  courses: CourseAttempt[],
  scheme: VtuSchemeConfig,
  semesterNumber = 1
): SemesterSgpaResult {
  let registeredCredits = 0
  let earnedCredits = 0
  let totalGradePoints = 0
  let activeBacklogs = 0

  for (const course of courses) {
    if (!isGradedCourse(course, scheme)) continue

    const def = scheme.subjects[course.subjectCode.trim().toUpperCase()]
    const credits = course.credits ?? def?.credits ?? 0
    const grade = resolveGrade(course, scheme)

    registeredCredits += credits
    totalGradePoints += credits * grade.gradePoints

    if (grade.isPass) {
      earnedCredits += credits
    } else {
      activeBacklogs += 1
    }
  }

  const sgpa = registeredCredits > 0 ? totalGradePoints / registeredCredits : 0
  return {
    semesterNumber,
    sgpa,
    displaySgpa: Math.round(sgpa * 100) / 100,
    registeredCredits,
    earnedCredits,
    totalGradePoints,
    activeBacklogs,
  }
}

export function convertCgpaToPercentage(
  cgpa: number,
  scheme: VtuSchemeConfig
): number {
  if (cgpa <= 0) return 0
  let pct = 0
  switch (scheme.percentageFormula.type) {
    case 'cgpa_x_10':
      pct = cgpa * 10
      break
    case 'cgpa_minus_0_75_x_10':
      pct = Math.max(0, (cgpa - 0.75) * 10)
      break
    case 'custom_expr':
    default:
      pct = cgpa * 10
      break
  }
  return Math.round(pct * 100) / 100
}

export interface VtuDivisionInfo {
  shortLabel: string
  fullLabel: string
}

export function classifyVtuDivision(
  percentage: number,
  activeBacklogs: number
): VtuDivisionInfo {
  if (activeBacklogs > 0) {
    return { shortLabel: 'PENDING', fullLabel: 'Backlogs Pending' }
  }
  if (percentage >= 70) {
    return { shortLabel: 'FCD', fullLabel: 'First Class with Distinction' }
  }
  if (percentage >= 60) {
    return { shortLabel: 'FC', fullLabel: 'First Class' }
  }
  if (percentage >= 50) {
    return { shortLabel: 'SC', fullLabel: 'Second Class' }
  }
  if (percentage >= 40) {
    return { shortLabel: 'PASS', fullLabel: 'Pass Class' }
  }
  return { shortLabel: 'FAIL', fullLabel: 'Below Pass Threshold' }
}

export function calculateCumulativeCgpa(
  semesters: SemesterRecord[],
  scheme: VtuSchemeConfig,
  options?: { isLateralEntry?: boolean }
): CumulativeCgpaResult {
  const sortedSemesters = [...semesters]
    .filter((s) => !(options?.isLateralEntry && s.semesterNumber <= 2))
    .sort((a, b) => a.semesterNumber - b.semesterNumber)

  const semesterResults = sortedSemesters.map((sem) =>
    calculateSemesterSgpa(sem.courses, scheme, sem.semesterNumber)
  )

  // Deduplicate repeated attempts by normalized subjectCode:
  // latest attempt in chronological semester order supersedes earlier attempts
  const latestAttemptByCode = new Map<
    string,
    { course: CourseAttempt; credits: number; isPass: boolean; gradePoints: number }
  >()
  let hasBacklogHistory = false

  for (const sem of sortedSemesters) {
    for (const course of sem.courses) {
      if (!isGradedCourse(course, scheme)) continue

      const code = course.subjectCode.trim().toUpperCase()
      const def = scheme.subjects[code]
      const credits = course.credits ?? def?.credits ?? 0
      const grade = resolveGrade(course, scheme)

      if (!grade.isPass || course.isBacklogAttempt) {
        hasBacklogHistory = true
      }

      const existing = latestAttemptByCode.get(code)
      // Keep latest attempt, unless an earlier attempt already passed and this one isn't higher
      if (!existing || !existing.isPass || grade.isPass) {
        latestAttemptByCode.set(code, {
          course,
          credits,
          isPass: grade.isPass,
          gradePoints: grade.gradePoints,
        })
      }
    }
  }

  let totalRegisteredCredits = 0
  let totalEarnedCredits = 0
  let totalGradePoints = 0
  let activeBacklogs = 0

  for (const entry of latestAttemptByCode.values()) {
    totalRegisteredCredits += entry.credits
    totalGradePoints += entry.credits * entry.gradePoints
    if (entry.isPass) {
      totalEarnedCredits += entry.credits
    } else {
      activeBacklogs += 1
    }
  }

  const cgpa =
    totalRegisteredCredits > 0 ? totalGradePoints / totalRegisteredCredits : 0
  const displayCgpa = Math.round(cgpa * 100) / 100

  return {
    cgpa,
    displayCgpa,
    percentage: convertCgpaToPercentage(displayCgpa, scheme),
    totalRegisteredCredits,
    totalEarnedCredits,
    totalGradePoints,
    activeBacklogs,
    hasBacklogHistory,
    semesterResults,
  }
}
