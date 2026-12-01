export type FeasibilityTier =
  | 'LOCKED_IN'
  | 'ACHIEVABLE'
  | 'STRETCH'
  | 'IMPOSSIBLE'

export interface TargetSolverResult {
  requiredSgpa: number
  isAchievable: boolean
  deltaFromCurrent: number
  feasibilityTier: FeasibilityTier
  message: string
}

export function solveRequiredSgpa(
  currentCgpa: number,
  completedCredits: number,
  targetCgpa: number,
  remainingCredits: number
): TargetSolverResult {
  const clampedTarget = Math.max(0, Math.min(10, targetCgpa))

  if (remainingCredits <= 0) {
    const achieved = currentCgpa >= clampedTarget
    return {
      requiredSgpa: achieved ? 0 : 10,
      isAchievable: achieved,
      deltaFromCurrent: Math.round((clampedTarget - currentCgpa) * 100) / 100,
      feasibilityTier: achieved ? 'LOCKED_IN' : 'IMPOSSIBLE',
      message: achieved
        ? 'Target CGPA already met with completed credits.'
        : 'No remaining credits left to raise CGPA.',
    }
  }

  const totalCredits = completedCredits + remainingCredits
  const rawRequired =
    (clampedTarget * totalCredits - currentCgpa * completedCredits) /
    remainingCredits
  const requiredSgpa = Math.round(rawRequired * 100) / 100
  const deltaFromCurrent = Math.round((rawRequired - currentCgpa) * 100) / 100

  if (rawRequired <= 0) {
    return {
      requiredSgpa: 0,
      isAchievable: true,
      deltaFromCurrent,
      feasibilityTier: 'LOCKED_IN',
      message: 'Already above target even at minimum passing grades.',
    }
  }

  if (rawRequired > 10.0) {
    return {
      requiredSgpa,
      isAchievable: false,
      deltaFromCurrent,
      feasibilityTier: 'IMPOSSIBLE',
      message: `Needs ${requiredSgpa.toFixed(2)} SGPA (> 10.00 max). Consider revaluation or backlog recovery.`,
    }
  }

  const feasibilityTier: FeasibilityTier =
    rawRequired <= 8.0 ? 'ACHIEVABLE' : 'STRETCH'

  return {
    requiredSgpa,
    isAchievable: true,
    deltaFromCurrent,
    feasibilityTier,
    message:
      feasibilityTier === 'ACHIEVABLE'
        ? `Need ${requiredSgpa.toFixed(2)} SGPA across ${remainingCredits} remaining credits.`
        : `Stretch goal: need ${requiredSgpa.toFixed(2)} SGPA across ${remainingCredits} credits.`,
  }
}
