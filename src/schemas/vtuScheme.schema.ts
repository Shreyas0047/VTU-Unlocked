export interface GradeBand {
  minMarks: number;       // Inclusive lower bound (0-100)
  maxMarks: number;       // Inclusive upper bound (0-100)
  gradeLetter: string;    // e.g., "O", "A+", "A", "B+", "B", "C", "P", "F"
  gradePoints: number;    // 10 down to 0
  isPass: boolean;
}

export interface PassingRules {
  minCiePercent: number;       // e.g., 40 (20/50)
  minSeePercent: number;       // e.g., 35 (18/50)
  minAggregatePercent: number; // e.g., 40 (40/100)
}

export interface SubjectDefinition {
  code: string;           // Normalized uppercase, e.g., "BCS501"
  title: string;
  credits: number;        // 0 for non-credit/mandatory audit courses
  semester?: number;
  category?: 'CORE' | 'ELECTIVE' | 'LAB' | 'PROJECT' | 'AUDIT';
  maxCie?: number;        // Defaults to scheme.defaultMaxCie (e.g., 50)
  maxSee?: number;        // Defaults to scheme.defaultMaxSee (e.g., 50; 0 for CIE-only)
}

export interface PlacementCutoffRule {
  id: string;
  label: string;          // e.g., "Super-Dream / Product", "Tier-1 / Dream", "Standard IT"
  minCgpa: number;
  maxActiveBacklogs: number;
  allowBacklogHistory: boolean;
}

export interface PercentageFormulaConfig {
  type: 'cgpa_minus_0_75_x_10' | 'cgpa_x_10' | 'custom_expr';
  notes?: string;
}

export interface VtuSchemeConfig {
  schemeId: string;       // e.g., "2022", "2021", "2018"
  label: string;
  defaultMaxCie: number;
  defaultMaxSee: number;
  passingRules: PassingRules;
  gradingScale: GradeBand[];
  percentageFormula: PercentageFormulaConfig;
  placementCutoffs: PlacementCutoffRule[];
  subjects: Record<string, SubjectDefinition>;
}
