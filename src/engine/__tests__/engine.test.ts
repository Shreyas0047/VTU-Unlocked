import { describe, expect, it } from 'vitest'
import { getSubjectsForDepartmentSemester } from '@/data/branchSubjects'
import { SCHEMES } from '@/data/schemes'
import { resolveGrade } from '../grading'
import {
  calculateCumulativeCgpa,
  calculateSemesterSgpa,
  classifyVtuDivision,
  convertCgpaToPercentage,
} from '../gpaCalculator'
import { solveRequiredSgpa } from '../targetSolver'
import { computeScenarioDiff, rankRevaluationRoi } from '../scenarioDiff'
import type { SimulationState, StudentAcademicProfile } from '@/types/academic'

const scheme2022 = SCHEMES['2022']
const scheme2018 = SCHEMES['2018']

describe('resolveGrade (VTU 2022)', () => {
  it('resolves exact grade boundaries accurately', () => {
    expect(resolveGrade({ id: '1', subjectCode: 'BCS501', credits: 4, totalMarks: 90 }, scheme2022)).toMatchObject({
      gradeLetter: 'O',
      gradePoints: 10,
      isPass: true,
      marksToNextGrade: null,
    })
    expect(resolveGrade({ id: '2', subjectCode: 'BCS501', credits: 4, totalMarks: 89 }, scheme2022)).toMatchObject({
      gradeLetter: 'A+',
      gradePoints: 9,
      marksToNextGrade: 1,
      nextGradeLetter: 'O',
    })
    expect(resolveGrade({ id: '3', subjectCode: 'BCS501', credits: 4, totalMarks: 40 }, scheme2022)).toMatchObject({
      gradeLetter: 'P',
      gradePoints: 4,
      isPass: true,
    })
    expect(resolveGrade({ id: '4', subjectCode: 'BCS501', credits: 4, totalMarks: 39 }, scheme2022)).toMatchObject({
      gradeLetter: 'F',
      gradePoints: 0,
      isPass: false,
    })
  })

  it('enforces component-level CIE >= 40% and SEE >= 35% passing thresholds', () => {
    const cieFail = resolveGrade(
      { id: 'c1', subjectCode: 'BCS501', credits: 4, cieMarks: 19, seeMarks: 40, totalMarks: 59 },
      scheme2022
    )
    expect(cieFail.isPass).toBe(false)
    expect(cieFail.failureReason).toBe('CIE_FAIL')

    const seeFail = resolveGrade(
      { id: 'c2', subjectCode: 'BCS501', credits: 4, cieMarks: 35, seeMarks: 17, totalMarks: 52 },
      scheme2022
    )
    expect(seeFail.isPass).toBe(false)
    expect(seeFail.failureReason).toBe('SEE_FAIL')
  })

  it('supports CIE-only courses where maxSee is 0', () => {
    const lab = resolveGrade(
      { id: 'lab1', subjectCode: 'BCS586', credits: 2, cieMarks: 82, seeMarks: 0, maxCie: 100, maxSee: 0, totalMarks: 82 },
      scheme2022
    )
    expect(lab.isPass).toBe(true)
    expect(lab.gradeLetter).toBe('A+')
  })
})

describe('SGPA, CGPA, and Percentage', () => {
  it('excludes 0-credit audit courses from SGPA denominator', () => {
    const res = calculateSemesterSgpa(
      [
        { id: 'a', subjectCode: 'BCS301', credits: 4, totalMarks: 92 },
        { id: 'b', subjectCode: 'BCS302', credits: 4, totalMarks: 82 },
        { id: 'audit', subjectCode: 'BNSK359', credits: 0, isAudit: true, totalMarks: 95 },
      ],
      scheme2022,
      3
    )
    expect(res.registeredCredits).toBe(8)
    expect(res.displaySgpa).toBe(9.5)
  })

  it('deduplicates repeated backlog attempts in cumulative CGPA', () => {
    const result = calculateCumulativeCgpa(
      [
        {
          semesterNumber: 3,
          courses: [
            { id: '1', subjectCode: 'BCS301', credits: 4, totalMarks: 85 },
            { id: '2', subjectCode: 'BCS302', credits: 4, cieMarks: 25, seeMarks: 12, totalMarks: 37, status: 'FAIL' },
          ],
        },
        {
          semesterNumber: 4,
          courses: [
            { id: '3', subjectCode: 'BCS302', credits: 4, cieMarks: 25, seeMarks: 38, totalMarks: 63, isBacklogAttempt: true, status: 'PASS' },
            { id: '4', subjectCode: 'BCS401', credits: 3, totalMarks: 90 },
          ],
        },
      ],
      scheme2022
    )

    // Credits: BCS301(4) + BCS302(4) + BCS401(3) = 11 (not 15)
    expect(result.totalRegisteredCredits).toBe(11)
    expect(result.activeBacklogs).toBe(0)
    expect(result.hasBacklogHistory).toBe(true)
    // (4*9 + 4*7 + 3*10) / 11 = 94 / 11 = 8.545... -> 8.55
    expect(result.displayCgpa).toBe(8.55)
    expect(result.percentage).toBe(85.5)
  })

  it('uses scheme-specific percentage formulas (2022 vs 2018)', () => {
    expect(convertCgpaToPercentage(8.2, scheme2022)).toBe(82)
    expect(convertCgpaToPercentage(8.2, scheme2018)).toBe(74.5)
    expect(classifyVtuDivision(72, 0).shortLabel).toBe('FCD')
    expect(classifyVtuDivision(64, 0).shortLabel).toBe('FC')
    expect(classifyVtuDivision(55, 0).shortLabel).toBe('SC')
    expect(classifyVtuDivision(78, 1).shortLabel).toBe('PENDING')
  })
})

describe('Target Solver & Scenario Diff', () => {
  it('solves required SGPA and detects impossible targets', () => {
    const achievable = solveRequiredSgpa(7.5, 100, 8.0, 60)
    expect(achievable.isAchievable).toBe(true)
    expect(achievable.requiredSgpa).toBe(8.83)

    const impossible = solveRequiredSgpa(6.0, 120, 8.5, 40)
    expect(impossible.isAchievable).toBe(false)
    expect(impossible.feasibilityTier).toBe('IMPOSSIBLE')
  })

  it('ranks revaluation ROI and detects placement cutoff unlocks', () => {
    const profile: StudentAcademicProfile = {
      usn: '1RV22CS042',
      schemeId: '2022',
      updatedAt: '2026-12-01T00:00:00Z',
      semesters: [
        {
          semesterNumber: 5,
          courses: [
            { id: 'c1', subjectCode: 'BCS501', credits: 4, cieMarks: 38, seeMarks: 30, totalMarks: 68 },
            { id: 'c2', subjectCode: 'BCS502', credits: 4, cieMarks: 42, seeMarks: 37, totalMarks: 79 },
            { id: 'c3', subjectCode: 'BCS503', credits: 4, cieMarks: 22, seeMarks: 15, totalMarks: 37, status: 'FAIL' },
          ],
        },
      ],
    }

    const roi = rankRevaluationRoi(profile, scheme2022)
    expect(roi[0].subjectCode).toBe('BCS503') // Clearing F->P (+4 GP) gives highest CGPA/mark
    expect(roi[1].subjectCode).toBe('BCS502') // 1 mark away from A+ (80)
    expect(roi[1].marksNeeded).toBe(1)

    const sim: SimulationState = {
      targetCgpa: 7.5,
      remainingCredits: 40,
      seeAdjustments: { c2: 38 }, // 79 -> 80 (A+)
      cieAdjustments: {},
      revaluationOverrides: {},
      simulatedClearedCourseIds: ['c3'],
      activePlacementPresetId: 'core-eng',
    }

    const diff = computeScenarioDiff(profile, sim, scheme2022)
    expect(diff.baselineBacklogs).toBe(1)
    expect(diff.simulatedBacklogs).toBe(0)
    expect(diff.newlyClearedCourseIds).toEqual(['c3'])
    expect(diff.gradeCrossings.some((g) => g.subjectCode === 'BCS502' && g.toGrade === 'A+')).toBe(true)
  })

  it('excludes PENDING auto-loaded subjects from activeBacklogs and adapts codes by scheme/cycle', () => {
    const sgpa = calculateSemesterSgpa(
      [
        { id: 'p1', subjectCode: 'BCS501', credits: 4, totalMarks: 0, status: 'PENDING' },
        { id: 'p2', subjectCode: 'BCS502', credits: 4, cieMarks: 42, seeMarks: 40, totalMarks: 82 },
      ],
      SCHEMES['2025'],
      5
    )
    expect(sgpa.activeBacklogs).toBe(0)
    expect(sgpa.registeredCredits).toBe(4)
    expect(sgpa.displaySgpa).toBe(9)

    const chemSubs = getSubjectsForDepartmentSemester('CSE', 1, {
      schemeId: '2025',
      cycle: 'CHEMISTRY',
    })
    expect(chemSubs.some((s) => s.code === 'BCHES202')).toBe(true)

    const s18 = getSubjectsForDepartmentSemester('CSE', 5, { schemeId: '2018' })
    expect(s18[0].code.startsWith('18')).toBe(true)
    expect(s18[0].maxCie).toBe(40)
  })
})
