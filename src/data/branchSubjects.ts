import type { SubjectDefinition } from '@/schemas/vtuScheme.schema'

export type VtuDepartment = 'CSE' | 'AIML' | 'ECE' | 'EEE' | 'ME' | 'CV'
export type FirstYearCycle = 'PHYSICS' | 'CHEMISTRY'

export const DEPARTMENTS: { id: VtuDepartment; label: string }[] = [
  { id: 'CSE', label: 'CSE / ISE' },
  { id: 'AIML', label: 'AI & ML / DS' },
  { id: 'ECE', label: 'ECE' },
  { id: 'EEE', label: 'EEE' },
  { id: 'ME', label: 'Mechanical' },
  { id: 'CV', label: 'Civil' },
]

const PHYSICS_CYCLE_SUBJECTS: SubjectDefinition[] = [
  { code: 'BMATS101', title: 'Mathematics-I', credits: 4, semester: 1, category: 'CORE', maxCie: 50, maxSee: 50 },
  { code: 'BPHYS102', title: 'Applied Physics', credits: 4, semester: 1, category: 'CORE', maxCie: 50, maxSee: 50 },
  { code: 'BPOPS103', title: 'Principles of Programming Using C', credits: 3, semester: 1, category: 'CORE', maxCie: 50, maxSee: 50 },
  { code: 'BESCK104A', title: 'Engineering Science Course-I', credits: 3, semester: 1, category: 'CORE', maxCie: 50, maxSee: 50 },
  { code: 'BETCK105H', title: 'Emerging Technology Course-I', credits: 3, semester: 1, category: 'CORE', maxCie: 50, maxSee: 50 },
  { code: 'BENGK106', title: 'Communicative English', credits: 1, semester: 1, category: 'CORE', maxCie: 50, maxSee: 50 },
  { code: 'BICOK107', title: 'Indian Constitution', credits: 1, semester: 1, category: 'CORE', maxCie: 50, maxSee: 50 },
  { code: 'BIDTK158', title: 'Innovation & Design Thinking', credits: 1, semester: 1, category: 'CORE', maxCie: 50, maxSee: 50 },
]

const CHEMISTRY_CYCLE_SUBJECTS: SubjectDefinition[] = [
  { code: 'BMATS201', title: 'Mathematics-II', credits: 4, semester: 2, category: 'CORE', maxCie: 50, maxSee: 50 },
  { code: 'BCHES202', title: 'Applied Chemistry', credits: 4, semester: 2, category: 'CORE', maxCie: 50, maxSee: 50 },
  { code: 'BCEDK203', title: 'Computer-Aided Engg Drawing', credits: 3, semester: 2, category: 'CORE', maxCie: 50, maxSee: 50 },
  { code: 'BESCK204B', title: 'Engineering Science Course-II', credits: 3, semester: 2, category: 'CORE', maxCie: 50, maxSee: 50 },
  { code: 'BPLCK205B', title: 'Programming Language Course-II', credits: 3, semester: 2, category: 'CORE', maxCie: 50, maxSee: 50 },
  { code: 'BPWSK206', title: 'Professional Writing Skills', credits: 1, semester: 2, category: 'CORE', maxCie: 50, maxSee: 50 },
  { code: 'BKSKK207', title: 'Samskrutika / Balake Kannada', credits: 1, semester: 2, category: 'CORE', maxCie: 50, maxSee: 50 },
  { code: 'BSFHK258', title: 'Scientific Foundations of Health', credits: 1, semester: 2, category: 'CORE', maxCie: 50, maxSee: 50 },
]

const FIRST_YEAR_SEM1 = PHYSICS_CYCLE_SUBJECTS
const FIRST_YEAR_SEM2 = CHEMISTRY_CYCLE_SUBJECTS

const BRANCH_CATALOG: Record<VtuDepartment, Record<number, SubjectDefinition[]>> = {
  CSE: {
    1: FIRST_YEAR_SEM1,
    2: FIRST_YEAR_SEM2,
    3: [
      { code: 'BCS301', title: 'Mathematics for Computer Science', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BCS302', title: 'Digital Design & Computer Org', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BCS303', title: 'Operating Systems', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BCS304', title: 'Data Structures & Applications', credits: 3, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BCSL305', title: 'Data Structures Lab', credits: 1, semester: 3, category: 'LAB', maxCie: 50, maxSee: 50 },
      { code: 'BCS306A', title: 'OOP with Java / C++', credits: 3, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BSCK307', title: 'Social Connect & Responsibility', credits: 1, semester: 3, maxCie: 100, maxSee: 0 },
      { code: 'BNSK359', title: 'NSS / PE / Yoga (Audit)', credits: 0, semester: 3, category: 'AUDIT', maxCie: 100, maxSee: 0 },
    ],
    4: [
      { code: 'BCS401', title: 'Analysis & Design of Algorithms', credits: 3, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BCS402', title: 'Microcontrollers', credits: 4, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BCS403', title: 'Database Management Systems', credits: 4, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BCSL404', title: 'ADA Lab', credits: 1, semester: 4, category: 'LAB', maxCie: 50, maxSee: 50 },
      { code: 'BCS405A', title: 'Discrete Mathematical Structures', credits: 3, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BBOC407', title: 'Biology for Engineers', credits: 2, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BUHK408', title: 'Universal Human Values', credits: 1, semester: 4, maxCie: 50, maxSee: 50 },
    ],
    5: [
      { code: 'BCS501', title: 'Software Engineering & PM', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BCS502', title: 'Computer Networks', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BCS503', title: 'Theory of Computation', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BCSL504', title: 'Web Technology Lab', credits: 1, semester: 5, category: 'LAB', maxCie: 50, maxSee: 50 },
      { code: 'BCS515A', title: 'Professional Elective-I', credits: 3, semester: 5, category: 'ELECTIVE', maxCie: 50, maxSee: 50 },
      { code: 'BCS586', title: 'Mini Project', credits: 2, semester: 5, category: 'PROJECT', maxCie: 100, maxSee: 0 },
      { code: 'BRMK557', title: 'Research Methodology & IPR', credits: 3, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BESK508', title: 'Environmental Studies', credits: 2, semester: 5, maxCie: 50, maxSee: 50 },
    ],
    6: [
      { code: 'BCS601', title: 'Cloud Computing / Full Stack', credits: 4, semester: 6, maxCie: 50, maxSee: 50 },
      { code: 'BCS602', title: 'Machine Learning', credits: 4, semester: 6, maxCie: 50, maxSee: 50 },
      { code: 'BCS613A', title: 'Professional Elective-II', credits: 3, semester: 6, category: 'ELECTIVE', maxCie: 50, maxSee: 50 },
      { code: 'BCS654A', title: 'Open Elective-I', credits: 3, semester: 6, category: 'ELECTIVE', maxCie: 50, maxSee: 50 },
      { code: 'BCS685', title: 'Project Phase-I', credits: 2, semester: 6, category: 'PROJECT', maxCie: 100, maxSee: 0 },
      { code: 'BCSL606', title: 'Machine Learning Lab', credits: 1, semester: 6, category: 'LAB', maxCie: 50, maxSee: 50 },
    ],
    7: [
      { code: 'BCS701', title: 'Internet of Things', credits: 4, semester: 7, maxCie: 50, maxSee: 50 },
      { code: 'BCS702', title: 'Parallel Computing', credits: 4, semester: 7, maxCie: 50, maxSee: 50 },
      { code: 'BCS703', title: 'Cryptography & Network Security', credits: 4, semester: 7, maxCie: 50, maxSee: 50 },
      { code: 'BCS714A', title: 'Professional Elective-III', credits: 3, semester: 7, category: 'ELECTIVE', maxCie: 50, maxSee: 50 },
      { code: 'BCS755A', title: 'Open Elective-II', credits: 3, semester: 7, category: 'ELECTIVE', maxCie: 50, maxSee: 50 },
      { code: 'BCS786', title: 'Major Project Phase-I', credits: 6, semester: 7, category: 'PROJECT', maxCie: 100, maxSee: 0 },
    ],
    8: [
      { code: 'BCS801A', title: 'Professional Elective (Online)', credits: 3, semester: 8, category: 'ELECTIVE', maxCie: 50, maxSee: 50 },
      { code: 'BCS802A', title: 'Open Elective (Online)', credits: 3, semester: 8, category: 'ELECTIVE', maxCie: 50, maxSee: 50 },
      { code: 'BCS803', title: 'Internship / Industry Training', credits: 10, semester: 8, category: 'PROJECT', maxCie: 50, maxSee: 50 },
    ],
  },
  AIML: {
    1: FIRST_YEAR_SEM1,
    2: FIRST_YEAR_SEM2,
    3: [
      { code: 'BCS301', title: 'Mathematics for CS / AI', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BCS302', title: 'Digital Design & Computer Org', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BCS303', title: 'Operating Systems', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BCS304', title: 'Data Structures & Applications', credits: 3, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BCSL305', title: 'Data Structures Lab', credits: 1, semester: 3, category: 'LAB', maxCie: 50, maxSee: 50 },
      { code: 'BAI306A', title: 'Python Programming for AI', credits: 3, semester: 3, maxCie: 50, maxSee: 50 },
    ],
    4: [
      { code: 'BCS401', title: 'Analysis & Design of Algorithms', credits: 3, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BAI402', title: 'Artificial Intelligence', credits: 4, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BCS403', title: 'Database Management Systems', credits: 4, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BCSL404', title: 'ADA Lab', credits: 1, semester: 4, category: 'LAB', maxCie: 50, maxSee: 50 },
      { code: 'BAI405A', title: 'Optimization Techniques', credits: 3, semester: 4, maxCie: 50, maxSee: 50 },
    ],
    5: [
      { code: 'BAI501', title: 'Machine Learning-I', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BAI502', title: 'Computer Networks', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BAI503', title: 'Data Visualization & Analytics', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BAIL504', title: 'Machine Learning Lab', credits: 1, semester: 5, category: 'LAB', maxCie: 50, maxSee: 50 },
      { code: 'BAI515A', title: 'Professional Elective-I', credits: 3, semester: 5, category: 'ELECTIVE', maxCie: 50, maxSee: 50 },
      { code: 'BAI586', title: 'Mini Project', credits: 2, semester: 5, category: 'PROJECT', maxCie: 100, maxSee: 0 },
    ],
    6: [
      { code: 'BAI601', title: 'Deep Learning', credits: 4, semester: 6, maxCie: 50, maxSee: 50 },
      { code: 'BAI602', title: 'Natural Language Processing', credits: 4, semester: 6, maxCie: 50, maxSee: 50 },
      { code: 'BAI613A', title: 'Professional Elective-II', credits: 3, semester: 6, category: 'ELECTIVE', maxCie: 50, maxSee: 50 },
      { code: 'BAIL606', title: 'Deep Learning Lab', credits: 1, semester: 6, category: 'LAB', maxCie: 50, maxSee: 50 },
    ],
    7: [
      { code: 'BAI701', title: 'Reinforcement Learning', credits: 4, semester: 7, maxCie: 50, maxSee: 50 },
      { code: 'BAI702', title: 'Computer Vision', credits: 4, semester: 7, maxCie: 50, maxSee: 50 },
      { code: 'BAI786', title: 'Major Project Phase-I', credits: 6, semester: 7, category: 'PROJECT', maxCie: 100, maxSee: 0 },
    ],
    8: [
      { code: 'BAI801A', title: 'Professional Elective (Online)', credits: 3, semester: 8, category: 'ELECTIVE', maxCie: 50, maxSee: 50 },
      { code: 'BAI803', title: 'Internship / Major Project', credits: 10, semester: 8, category: 'PROJECT', maxCie: 50, maxSee: 50 },
    ],
  },
  ECE: {
    1: FIRST_YEAR_SEM1,
    2: FIRST_YEAR_SEM2,
    3: [
      { code: 'BMATEC301', title: 'Mathematics-III for ECE', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BEC302', title: 'Digital System Design', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BEC303', title: 'Electronic Principles & Circuits', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BEC304', title: 'Network Analysis', credits: 3, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BECL305', title: 'Analog & Digital Lab', credits: 1, semester: 3, category: 'LAB', maxCie: 50, maxSee: 50 },
    ],
    4: [
      { code: 'BEC401', title: 'Electromagnetics Theory', credits: 3, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BEC402', title: 'Principles of Communication Systems', credits: 4, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BEC403', title: 'Control Systems', credits: 4, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BECL404', title: 'Communication Lab', credits: 1, semester: 4, category: 'LAB', maxCie: 50, maxSee: 50 },
    ],
    5: [
      { code: 'BEC501', title: 'Technological Innovation & Mgmt', credits: 3, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BEC502', title: 'Digital Signal Processing', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BEC503', title: 'Digital Communication', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BECL504', title: 'DSP Lab', credits: 1, semester: 5, category: 'LAB', maxCie: 50, maxSee: 50 },
      { code: 'BEC586', title: 'Mini Project', credits: 2, semester: 5, category: 'PROJECT', maxCie: 100, maxSee: 0 },
    ],
    6: [
      { code: 'BEC601', title: 'Embedded Systems', credits: 4, semester: 6, maxCie: 50, maxSee: 50 },
      { code: 'BEC602', title: 'VLSI Design & Testing', credits: 4, semester: 6, maxCie: 50, maxSee: 50 },
      { code: 'BECL606', title: 'VLSI Lab', credits: 1, semester: 6, category: 'LAB', maxCie: 50, maxSee: 50 },
    ],
    7: [
      { code: 'BEC701', title: 'Microwave & Antenna Theory', credits: 4, semester: 7, maxCie: 50, maxSee: 50 },
      { code: 'BEC702', title: 'Wireless & Cellular Comm', credits: 4, semester: 7, maxCie: 50, maxSee: 50 },
      { code: 'BEC786', title: 'Major Project Phase-I', credits: 6, semester: 7, category: 'PROJECT', maxCie: 100, maxSee: 0 },
    ],
    8: [
      { code: 'BEC801A', title: 'Professional Elective (Online)', credits: 3, semester: 8, category: 'ELECTIVE', maxCie: 50, maxSee: 50 },
      { code: 'BEC803', title: 'Internship / Major Project', credits: 10, semester: 8, category: 'PROJECT', maxCie: 50, maxSee: 50 },
    ],
  },
  EEE: {
    1: FIRST_YEAR_SEM1,
    2: FIRST_YEAR_SEM2,
    3: [
      { code: 'BMATEE301', title: 'Mathematics-III for EEE', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BEE302', title: 'Electric Circuit Analysis', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BEE303', title: 'Analog Electronic Circuits', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BEE304', title: 'Transformers & Generators', credits: 3, semester: 3, maxCie: 50, maxSee: 50 },
    ],
    4: [
      { code: 'BEE401', title: 'Electric Motors', credits: 4, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BEE402', title: 'Transmission & Distribution', credits: 4, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BEE403', title: 'Microcontrollers', credits: 3, semester: 4, maxCie: 50, maxSee: 50 },
    ],
    5: [
      { code: 'BEE501', title: 'Power Electronics', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BEE502', title: 'Signals & Systems', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BEE503', title: 'Power System Analysis-I', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
    ],
    6: [
      { code: 'BEE601', title: 'Power System Analysis-II', credits: 4, semester: 6, maxCie: 50, maxSee: 50 },
      { code: 'BEE602', title: 'Switchgear & Protection', credits: 4, semester: 6, maxCie: 50, maxSee: 50 },
    ],
    7: [
      { code: 'BEE701', title: 'High Voltage Engineering', credits: 4, semester: 7, maxCie: 50, maxSee: 50 },
      { code: 'BEE786', title: 'Major Project Phase-I', credits: 6, semester: 7, category: 'PROJECT', maxCie: 100, maxSee: 0 },
    ],
    8: [
      { code: 'BEE803', title: 'Internship / Major Project', credits: 10, semester: 8, category: 'PROJECT', maxCie: 50, maxSee: 50 },
    ],
  },
  ME: {
    1: FIRST_YEAR_SEM1,
    2: FIRST_YEAR_SEM2,
    3: [
      { code: 'BMATME301', title: 'Mathematics-III for ME', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BME302', title: 'Mechanics of Materials', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BME303', title: 'Manufacturing Process', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BME304', title: 'Basic Thermodynamics', credits: 3, semester: 3, maxCie: 50, maxSee: 50 },
    ],
    4: [
      { code: 'BME401', title: 'Applied Thermodynamics', credits: 4, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BME402', title: 'Fluid Mechanics', credits: 4, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BME403', title: 'Kinematics of Machines', credits: 3, semester: 4, maxCie: 50, maxSee: 50 },
    ],
    5: [
      { code: 'BME501', title: 'Dynamics of Machines', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BME502', title: 'Heat Transfer', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BME503', title: 'Design of Machine Elements', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
    ],
    6: [
      { code: 'BME601', title: 'Finite Element Methods', credits: 4, semester: 6, maxCie: 50, maxSee: 50 },
      { code: 'BME602', title: 'CAD / CAM & Automation', credits: 4, semester: 6, maxCie: 50, maxSee: 50 },
    ],
    7: [
      { code: 'BME701', title: 'Control Engineering', credits: 4, semester: 7, maxCie: 50, maxSee: 50 },
      { code: 'BME786', title: 'Major Project Phase-I', credits: 6, semester: 7, category: 'PROJECT', maxCie: 100, maxSee: 0 },
    ],
    8: [
      { code: 'BME803', title: 'Internship / Major Project', credits: 10, semester: 8, category: 'PROJECT', maxCie: 50, maxSee: 50 },
    ],
  },
  CV: {
    1: FIRST_YEAR_SEM1,
    2: FIRST_YEAR_SEM2,
    3: [
      { code: 'BMATCV301', title: 'Mathematics-III for Civil', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BCV302', title: 'Strength of Materials', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BCV303', title: 'Fluid Mechanics', credits: 4, semester: 3, maxCie: 50, maxSee: 50 },
      { code: 'BCV304', title: 'Building Materials & Construction', credits: 3, semester: 3, maxCie: 50, maxSee: 50 },
    ],
    4: [
      { code: 'BCV401', title: 'Analysis of Determinate Structures', credits: 4, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BCV402', title: 'Geotechnical Engineering', credits: 4, semester: 4, maxCie: 50, maxSee: 50 },
      { code: 'BCV403', title: 'Water Supply & Treatment', credits: 3, semester: 4, maxCie: 50, maxSee: 50 },
    ],
    5: [
      { code: 'BCV501', title: 'Design of RC Structural Elements', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BCV502', title: 'Highway Engineering', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
      { code: 'BCV503', title: 'Hydrology & Irrigation', credits: 4, semester: 5, maxCie: 50, maxSee: 50 },
    ],
    6: [
      { code: 'BCV601', title: 'Design of Steel Structures', credits: 4, semester: 6, maxCie: 50, maxSee: 50 },
      { code: 'BCV602', title: 'Applied Geotechnical Engg', credits: 4, semester: 6, maxCie: 50, maxSee: 50 },
    ],
    7: [
      { code: 'BCV701', title: 'Quantity Surveying & Estimation', credits: 4, semester: 7, maxCie: 50, maxSee: 50 },
      { code: 'BCV786', title: 'Major Project Phase-I', credits: 6, semester: 7, category: 'PROJECT', maxCie: 100, maxSee: 0 },
    ],
    8: [
      { code: 'BCV803', title: 'Internship / Major Project', credits: 10, semester: 8, category: 'PROJECT', maxCie: 50, maxSee: 50 },
    ],
  },
}

function adaptSubjectForScheme(
  sub: SubjectDefinition,
  schemeId: string
): SubjectDefinition {
  if (schemeId === '2018') {
    const code = sub.code.replace(/^B/, '18')
    return {
      ...sub,
      code,
      maxCie: sub.maxSee === 0 ? 100 : 40,
      maxSee: sub.maxSee === 0 ? 0 : 60,
    }
  }
  if (schemeId === '2021') {
    const code = sub.code.replace(/^B/, '21')
    return { ...sub, code }
  }
  return sub
}

export function getSubjectsForDepartmentSemester(
  department: VtuDepartment,
  semesterNumber: number,
  options?: { schemeId?: string; cycle?: FirstYearCycle }
): SubjectDefinition[] {
  let list: SubjectDefinition[]
  if (semesterNumber <= 2 && options?.cycle) {
    list =
      options.cycle === 'PHYSICS'
        ? PHYSICS_CYCLE_SUBJECTS
        : CHEMISTRY_CYCLE_SUBJECTS
  } else {
    list = BRANCH_CATALOG[department]?.[semesterNumber] ?? []
  }

  const schemeId = options?.schemeId ?? '2022'
  return list.map((sub) => adaptSubjectForScheme(sub, schemeId))
}
