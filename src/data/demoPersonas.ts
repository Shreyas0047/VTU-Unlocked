import type { StudentAcademicProfile } from '@/types/academic'

export interface DemoPersona {
  id: string
  label: string
  subtitle: string
  profile: StudentAcademicProfile
}

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    id: 'borderline-7',
    label: '6.88 CGPA · 1 Backlog',
    subtitle: 'Chasing 7.0 Core Cutoff + 1 mark from A+ in CN',
    profile: {
      usn: '1RV22CS042',
      schemeId: '2022',
      isLateralEntry: false,
      updatedAt: '2026-12-01T10:00:00Z',
      semesters: [
        {
          semesterNumber: 1,
          label: 'Sem 1',
          courses: [
            { id: 's1-1', subjectCode: 'BMATS101', subjectTitle: 'Mathematics-I for CSE', credits: 4, cieMarks: 39, seeMarks: 35, totalMarks: 74 },
            { id: 's1-2', subjectCode: 'BPHYS102', subjectTitle: 'Applied Physics for CSE', credits: 4, cieMarks: 36, seeMarks: 31, totalMarks: 67 },
            { id: 's1-3', subjectCode: 'BPOPS103', subjectTitle: 'Programming Using C', credits: 3, cieMarks: 42, seeMarks: 36, totalMarks: 78 },
            { id: 's1-4', subjectCode: 'BESCK104A', subjectTitle: 'Intro to Civil Engg', credits: 3, cieMarks: 34, seeMarks: 28, totalMarks: 62 },
            { id: 's1-5', subjectCode: 'BENGK106', subjectTitle: 'Communicative English', credits: 1, cieMarks: 43, seeMarks: 40, totalMarks: 83 },
          ],
        },
        {
          semesterNumber: 2,
          label: 'Sem 2',
          courses: [
            { id: 's2-1', subjectCode: 'BMATS201', subjectTitle: 'Mathematics-II for CSE', credits: 4, cieMarks: 35, seeMarks: 31, totalMarks: 66 },
            { id: 's2-2', subjectCode: 'BCHES202', subjectTitle: 'Applied Chemistry for CSE', credits: 4, cieMarks: 38, seeMarks: 33, totalMarks: 71 },
            { id: 's2-3', subjectCode: 'BCEDK203', subjectTitle: 'CAED', credits: 3, cieMarks: 44, seeMarks: 40, totalMarks: 84 },
            { id: 's2-4', subjectCode: 'BPWSK206', subjectTitle: 'Professional Writing', credits: 1, cieMarks: 42, seeMarks: 39, totalMarks: 81 },
          ],
        },
        {
          semesterNumber: 3,
          label: 'Sem 3',
          courses: [
            { id: 's3-1', subjectCode: 'BCS301', subjectTitle: 'Math for CS', credits: 4, cieMarks: 33, seeMarks: 29, totalMarks: 62 },
            { id: 's3-2', subjectCode: 'BCS302', subjectTitle: 'DDCO', credits: 4, cieMarks: 38, seeMarks: 34, totalMarks: 72 },
            { id: 's3-3', subjectCode: 'BCS303', subjectTitle: 'Operating Systems', credits: 4, cieMarks: 40, seeMarks: 38, totalMarks: 78 },
            { id: 's3-4', subjectCode: 'BCS304', subjectTitle: 'Data Structures', credits: 3, cieMarks: 42, seeMarks: 39, totalMarks: 81 },
            { id: 's3-5', subjectCode: 'BCSL305', subjectTitle: 'DS Lab', credits: 1, cieMarks: 46, seeMarks: 45, totalMarks: 91 },
            { id: 's3-6', subjectCode: 'BNSK359', subjectTitle: 'NSS (Audit)', credits: 0, cieMarks: 88, seeMarks: 0, maxCie: 100, maxSee: 0, totalMarks: 88, isAudit: true },
          ],
        },
        {
          semesterNumber: 4,
          label: 'Sem 4',
          courses: [
            { id: 's4-1', subjectCode: 'BCS401', subjectTitle: 'Analysis & Design of Algorithms', credits: 3, cieMarks: 36, seeMarks: 33, totalMarks: 69 },
            { id: 's4-2', subjectCode: 'BCS402', subjectTitle: 'Microcontrollers', credits: 4, cieMarks: 34, seeMarks: 28, totalMarks: 62 },
            { id: 's4-3', subjectCode: 'BCS403', subjectTitle: 'DBMS', credits: 4, cieMarks: 41, seeMarks: 38, totalMarks: 79 },
            { id: 's4-4', subjectCode: 'BCSL404', subjectTitle: 'ADA Lab', credits: 1, cieMarks: 47, seeMarks: 45, totalMarks: 92 },
          ],
        },
        {
          semesterNumber: 5,
          label: 'Sem 5',
          courses: [
            { id: 's5-1', subjectCode: 'BCS501', subjectTitle: 'Software Engineering', credits: 4, cieMarks: 39, seeMarks: 29, totalMarks: 68 },
            { id: 's5-2', subjectCode: 'BCS502', subjectTitle: 'Computer Networks', credits: 4, cieMarks: 42, seeMarks: 37, totalMarks: 79 },
            { id: 's5-3', subjectCode: 'BCS503', subjectTitle: 'Theory of Computation', credits: 4, cieMarks: 22, seeMarks: 15, totalMarks: 37, status: 'FAIL' },
            { id: 's5-4', subjectCode: 'BCSL504', subjectTitle: 'Web Tech Lab', credits: 1, cieMarks: 45, seeMarks: 44, totalMarks: 89 },
            { id: 's5-5', subjectCode: 'BCS586', subjectTitle: 'Mini Project', credits: 2, cieMarks: 87, seeMarks: 0, maxCie: 100, maxSee: 0, totalMarks: 87 },
          ],
        },
      ],
    },
  },
  {
    id: 'dream-chaser',
    label: '8.42 CGPA · Dream',
    subtitle: 'Sem 6 clean record chasing 8.50 Super-Dream plane',
    profile: {
      usn: '1MS22CS108',
      schemeId: '2022',
      isLateralEntry: false,
      updatedAt: '2026-12-01T10:00:00Z',
      semesters: [
        {
          semesterNumber: 1,
          label: 'Sem 1',
          courses: [
            { id: 'dc1-1', subjectCode: 'BMATS101', subjectTitle: 'Mathematics-I', credits: 4, cieMarks: 45, seeMarks: 41, totalMarks: 86 },
            { id: 'dc1-2', subjectCode: 'BPHYS102', subjectTitle: 'Applied Physics', credits: 4, cieMarks: 41, seeMarks: 38, totalMarks: 79 },
            { id: 'dc1-3', subjectCode: 'BPOPS103', subjectTitle: 'Programming in C', credits: 3, cieMarks: 46, seeMarks: 44, totalMarks: 90 },
          ],
        },
        {
          semesterNumber: 2,
          label: 'Sem 2',
          courses: [
            { id: 'dc2-1', subjectCode: 'BMATS201', subjectTitle: 'Mathematics-II', credits: 4, cieMarks: 42, seeMarks: 39, totalMarks: 81 },
            { id: 'dc2-2', subjectCode: 'BCHES202', subjectTitle: 'Applied Chemistry', credits: 4, cieMarks: 40, seeMarks: 36, totalMarks: 76 },
            { id: 'dc2-3', subjectCode: 'BCEDK203', subjectTitle: 'CAED', credits: 3, cieMarks: 45, seeMarks: 42, totalMarks: 87 },
          ],
        },
        {
          semesterNumber: 3,
          label: 'Sem 3',
          courses: [
            { id: 'dc3-1', subjectCode: 'BCS301', subjectTitle: 'Math for CS', credits: 4, cieMarks: 44, seeMarks: 41, totalMarks: 85 },
            { id: 'dc3-2', subjectCode: 'BCS303', subjectTitle: 'Operating Systems', credits: 4, cieMarks: 43, seeMarks: 40, totalMarks: 83 },
            { id: 'dc3-3', subjectCode: 'BCS304', subjectTitle: 'Data Structures', credits: 3, cieMarks: 47, seeMarks: 45, totalMarks: 92 },
          ],
        },
        {
          semesterNumber: 4,
          label: 'Sem 4',
          courses: [
            { id: 'dc4-1', subjectCode: 'BCS401', subjectTitle: 'Algorithms', credits: 3, cieMarks: 45, seeMarks: 44, totalMarks: 89 },
            { id: 'dc4-2', subjectCode: 'BCS403', subjectTitle: 'DBMS', credits: 4, cieMarks: 44, seeMarks: 43, totalMarks: 87 },
          ],
        },
        {
          semesterNumber: 5,
          label: 'Sem 5',
          courses: [
            { id: 'dc5-1', subjectCode: 'BCS501', subjectTitle: 'Software Engineering', credits: 4, cieMarks: 43, seeMarks: 36, totalMarks: 79 },
            { id: 'dc5-2', subjectCode: 'BCS502', subjectTitle: 'Computer Networks', credits: 4, cieMarks: 44, seeMarks: 44, totalMarks: 88 },
            { id: 'dc5-3', subjectCode: 'BCS503', subjectTitle: 'Theory of Computation', credits: 4, cieMarks: 40, seeMarks: 38, totalMarks: 78 },
          ],
        },
        {
          semesterNumber: 6,
          label: 'Sem 6',
          courses: [
            { id: 'dc6-1', subjectCode: 'BCS601', subjectTitle: 'Cloud Computing', credits: 4, cieMarks: 45, seeMarks: 43, totalMarks: 88 },
            { id: 'dc6-2', subjectCode: 'BCS602', subjectTitle: 'Machine Learning', credits: 4, cieMarks: 47, seeMarks: 44, totalMarks: 91 },
          ],
        },
      ],
    },
  },
  {
    id: 'lateral-entry',
    label: 'Lateral Entry · Sem 3–5',
    subtitle: 'Diploma entry starting Sem 3 (2022 Scheme)',
    profile: {
      usn: '1BI23CS405',
      schemeId: '2022',
      isLateralEntry: true,
      updatedAt: '2026-12-01T10:00:00Z',
      semesters: [
        {
          semesterNumber: 3,
          label: 'Sem 3',
          courses: [
            { id: 'le3-1', subjectCode: 'BCS301', subjectTitle: 'Math for CS', credits: 4, cieMarks: 36, seeMarks: 32, totalMarks: 68 },
            { id: 'le3-2', subjectCode: 'BCS302', subjectTitle: 'DDCO', credits: 4, cieMarks: 40, seeMarks: 39, totalMarks: 79 },
            { id: 'le3-3', subjectCode: 'BCS303', subjectTitle: 'Operating Systems', credits: 4, cieMarks: 42, seeMarks: 41, totalMarks: 83 },
          ],
        },
        {
          semesterNumber: 4,
          label: 'Sem 4',
          courses: [
            { id: 'le4-1', subjectCode: 'BCS401', subjectTitle: 'Algorithms', credits: 3, cieMarks: 44, seeMarks: 40, totalMarks: 84 },
            { id: 'le4-2', subjectCode: 'BCS403', subjectTitle: 'DBMS', credits: 4, cieMarks: 41, seeMarks: 37, totalMarks: 78 },
          ],
        },
        {
          semesterNumber: 5,
          label: 'Sem 5',
          courses: [
            { id: 'le5-1', subjectCode: 'BCS501', subjectTitle: 'Software Engineering', credits: 4, cieMarks: 40, seeMarks: 39, totalMarks: 79 },
            { id: 'le5-2', subjectCode: 'BCS502', subjectTitle: 'Computer Networks', credits: 4, cieMarks: 45, seeMarks: 44, totalMarks: 89 },
          ],
        },
      ],
    },
  },
]
