import { describe, expect, it } from 'vitest'
import { SCHEMES } from '@/data/schemes'
import { reconstructRowsFromTokens } from '../parseResultPdf'

const scheme2022 = SCHEMES['2022']

describe('PDF coordinate row reconstructor', () => {
  it('reconstructs VTU subject rows from (x, y) tokens', () => {
    const tokens = [
      { str: 'University Seat Number : 1RV22CS042', x: 40, y: 700 },
      { str: 'Semester : 5', x: 40, y: 680 },
      { str: 'BCS501', x: 40, y: 640 },
      { str: 'Software Engineering', x: 120, y: 641 },
      { str: '42', x: 320, y: 640 },
      { str: '38', x: 360, y: 640 },
      { str: '80', x: 400, y: 640 },
      { str: 'P', x: 440, y: 640 },
      { str: 'BCS503', x: 40, y: 610 },
      { str: 'Theory of Computation', x: 120, y: 610 },
      { str: '22', x: 320, y: 610 },
      { str: '15', x: 360, y: 610 },
      { str: '37', x: 400, y: 610 },
      { str: 'F', x: 440, y: 610 },
    ]

    const result = reconstructRowsFromTokens(tokens, scheme2022)
    expect(result.usn).toBe('1RV22CS042')
    expect(result.rows).toHaveLength(2)
    expect(result.rows[0]).toMatchObject({
      subjectCode: 'BCS501',
      semesterNumber: 5,
      cieMarks: 42,
      seeMarks: 38,
      totalMarks: 80,
      status: 'PASS',
      confidence: 'HIGH',
    })
    expect(result.rows[1]).toMatchObject({
      subjectCode: 'BCS503',
      status: 'FAIL',
    })
  })
})
