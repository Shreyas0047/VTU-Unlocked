import type { VtuSchemeConfig } from '@/schemas/vtuScheme.schema'
import type {
  AttemptStatus,
  ParsedImportResult,
  ParsedImportRow,
} from '@/types/academic'

const USN_REGEX = /\b([1-4][A-Z]{2}\d{2}[A-Z]{2,3}\d{3})\b/i
const CODE_REGEX = /\b([0-9]{2}[A-Z]{2,4}[0-9]{2,3}|B[A-Z]{2,4}[0-9]{3}[A-Z]?)\b/i

function mapStatus(raw: string): AttemptStatus {
  const s = raw.trim().toUpperCase()
  if (s === 'P' || s === 'PASS') return 'PASS'
  if (s === 'F' || s === 'FAIL') return 'FAIL'
  if (s === 'A' || s === 'AB' || s === 'ABSENT') return 'ABSENT'
  if (s === 'W' || s === 'WH' || s === 'WITHHELD') return 'WITHHELD'
  return 'PASS'
}

function inferSemesterFromCode(code: string): number {
  const match = code.match(/(\d)\d{2}[A-Z]?$/)
  if (match) {
    const sem = parseInt(match[1], 10)
    if (sem >= 1 && sem <= 8) return sem
  }
  return 1
}

export function parseResultHtml(
  htmlString: string,
  scheme: VtuSchemeConfig
): ParsedImportResult {
  const parser = new DOMParser()
  const doc = parser.parseFromString(htmlString, 'text/html')
  const fullText = doc.body?.textContent ?? htmlString

  const usnMatch = fullText.match(USN_REGEX)
  const usn = usnMatch ? usnMatch[1].toUpperCase() : undefined

  const semHeadingMatch = fullText.match(/Semester\s*[:\-]?\s*(\d)/i)
  const detectedSem = semHeadingMatch ? parseInt(semHeadingMatch[1], 10) : undefined

  const rows: ParsedImportRow[] = []
  const warnings: string[] = []

  // Support both <tr> tables and VTU's .divTableRow layout
  const candidateRows = Array.from(
    doc.querySelectorAll('tr, .divTableRow')
  )

  for (const rowEl of candidateRows) {
    const cells = Array.from(
      rowEl.querySelectorAll('td, th, .divTableCell')
    ).map((c) => (c.textContent ?? '').replace(/\s+/g, ' ').trim())

    if (cells.length < 4) continue

    const codeIdx = cells.findIndex((c) => CODE_REGEX.test(c))
    if (codeIdx === -1) continue

    const codeMatch = cells[codeIdx].match(CODE_REGEX)
    if (!codeMatch) continue
    const subjectCode = codeMatch[1].toUpperCase()

    const title = cells[codeIdx + 1] && !/^\d+$/.test(cells[codeIdx + 1])
      ? cells[codeIdx + 1]
      : undefined

    const numericCells = cells
      .slice(codeIdx + 1)
      .filter((c) => /^\d{1,3}$/.test(c))
      .map((c) => parseInt(c, 10))

    if (numericCells.length === 0) continue

    let cieMarks: number | undefined
    let seeMarks: number | undefined
    let totalMarks = 0

    if (numericCells.length >= 3) {
      cieMarks = numericCells[0]
      seeMarks = numericCells[1]
      totalMarks = numericCells[2]
    } else if (numericCells.length === 2) {
      cieMarks = numericCells[0]
      seeMarks = numericCells[1]
      totalMarks = cieMarks + seeMarks
    } else {
      totalMarks = numericCells[0]
    }

    const statusCell = cells.find((c) => /^(P|F|A|AB|W|PASS|FAIL|ABSENT|WITHHELD)$/i.test(c))
    const status = statusCell ? mapStatus(statusCell) : totalMarks >= 40 ? 'PASS' : 'FAIL'

    const def = scheme.subjects[subjectCode]
    const rowWarnings: string[] = []
    if (!def) {
      rowWarnings.push('Subject not in scheme map; verify credits')
    }
    if (cieMarks !== undefined && seeMarks !== undefined && cieMarks + seeMarks !== totalMarks) {
      rowWarnings.push('CIE + SEE does not equal Total; verify marks')
    }

    rows.push({
      id: `html-${subjectCode}-${rows.length}`,
      semesterNumber: detectedSem ?? def?.semester ?? inferSemesterFromCode(subjectCode),
      subjectCode,
      subjectTitle: title || def?.title || subjectCode,
      credits: def?.credits ?? 3,
      cieMarks,
      seeMarks,
      maxCie: def?.maxCie,
      maxSee: def?.maxSee,
      totalMarks: Math.min(100, Math.max(0, totalMarks)),
      status,
      isAudit: def?.category === 'AUDIT',
      confidence: rowWarnings.length === 0 ? 'HIGH' : 'MEDIUM',
      warnings: rowWarnings,
    })
  }

  if (rows.length === 0) {
    warnings.push('No VTU subject rows detected in HTML. Try Manual Marks Grid or verify file.')
  }

  return {
    usn,
    detectedSchemeId: usn?.includes('22') ? '2022' : usn?.includes('21') ? '2021' : undefined,
    rows,
    warnings,
  }
}
