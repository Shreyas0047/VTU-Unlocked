export type AttemptStatus = 'PASS' | 'FAIL' | 'ABSENT' | 'WITHHELD' | 'PENDING';

export interface CourseAttempt {
  id: string;
  subjectCode: string;
  subjectTitle?: string;
  credits: number;
  cieMarks?: number;
  seeMarks?: number;
  maxCie?: number;
  maxSee?: number;
  totalMarks: number;          // 0-100 scale
  revaluationMarks?: number;
  isBacklogAttempt?: boolean;
  isAudit?: boolean;
  status?: AttemptStatus;
}

export interface SemesterRecord {
  semesterNumber: number;      // 1..8
  label?: string;              // e.g., "Sem 5"
  courses: CourseAttempt[];
}

export interface CustomCutoffRule {
  id: string;
  label: string;
  minCgpa: number;
}

export interface SimulationState {
  targetCgpa: number;
  remainingCredits: number;
  seeAdjustments: Record<string, number>;        // courseId -> simulated SEE marks
  cieAdjustments: Record<string, number>;        // courseId -> simulated CIE marks
  revaluationOverrides: Record<string, number>;  // courseId -> simulated total marks
  simulatedClearedCourseIds: string[];           // backlog course IDs marked cleared
  activePlacementPresetId: string;
  customCutoffs?: CustomCutoffRule[];
}

export interface StudentAcademicProfile {
  usn?: string;
  schemeId: string;
  department?: 'CSE' | 'AIML' | 'ECE' | 'EEE' | 'ME' | 'CV';
  isLateralEntry?: boolean;
  semesters: SemesterRecord[];
  updatedAt: string;
}

export interface ParsedImportRow extends CourseAttempt {
  semesterNumber: number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  warnings: string[];
}

export interface ParsedImportResult {
  usn?: string;
  detectedSchemeId?: string;
  rows: ParsedImportRow[];
  warnings: string[];
}

export type CameraViewMode = 'OVERVIEW' | 'SIMULATOR' | 'CUTOFFS';
