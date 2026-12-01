import * as pdfjsLib from 'pdfjs-dist'
import type { VtuSchemeConfig } from '@/schemas/vtuScheme.schema'
import type {
  AttemptStatus,
  ParsedImportResult,
  ParsedImportRow,
} from '@/types/academic'

// Configure pdfjs worker via CDN/module URL fallback
if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString()
}

export interface PdfTextToken {
  str: string
  x: number
  y: number
}

const USN_REGEX = /\b([1-4][A-Z]{2}\d{2}[A-Z]{2,3}\d{3})\b/i
const CODE_REGEX = /\b([0-9]{2}[A-Z]{2,4}[0-9]{2,3}|B[A-Z]{2,4}[0-9]{3}[A-Z]?)\b/i

function inferSemesterFromCode(code: string): number {
  const match = code.match(/(\d)\d{2}[A-Z]?$/)
  if (match) {
    const sem = parseInt(match[1], 10)
    if (sem >= 1 && sem <= 8) return sem
  }
  return 1
}

export function reconstructRowsFromTokens(
  tokens: PdfTextToken[],
  scheme: VtuSchemeConfig
): ParsedImportResult {
  // Group tokens by Y coordinate within +/- 4pt tolerance
  const lines: { y: number; items: PdfTextToken[] }[] = []
  const sorted = [...tokens].sort((a, b) => b.y - a.y || a.x - b.x)

  for (const tok of sorted) {
    const trimmed = tok.str.trim()
    if (!trimmed) continue
    const existing = lines.find((l) => Math.abs(l.y - tok.y) <= 4)
    if (existing) {
      existing.items.push(tok)
    } else {
      lines.push({ y: tok.y, items: [tok] })
    }
  }

  let usn: string | undefined
  let detectedSem: number | undefined
  const rows: ParsedImportRow[] = []
  const warnings: string[] = []

  for (const line of lines) {
    line.items.sort((a, b) => a.x - b.x)
    const cells = line.items.map((i) => i.str.trim()).filter(Boolean)
    const joined = cells.join(' ')

    if (!usn) {
      const m = joined.match(USN_REGEX)
      if (m) usn = m[1].toUpperCase()
    }
    if (!detectedSem) {
      const sm = joined.match(/Semester\s*[:\-]?\s*(\d)/i)
      if (sm) detectedSem = parseInt(sm[1], 10)
    }

    const codeIdx = cells.findIndex((c) => CODE_REGEX.test(c))
    if (codeIdx === -1) continue

    const codeMatch = cells[codeIdx].match(CODE_REGEX)
    if (!codeMatch) continue
    const subjectCode = codeMatch[1].toUpperCase()

    const afterCode = cells.slice(codeIdx + 1)
    const nums = afterCode
      .filter((c) => /^\d{1,3}$/.test(c))
      .map((c) => parseInt(c, 10))
    if (nums.length === 0) continue

    const titleParts = afterCode.filter(
      (c) => !/^\d{1,3}$/.test(c) && !/^(P|F|A|AB|W|PASS|FAIL)$/i.test(c)
    )
    const title = titleParts.join(' ').trim()

    let cieMarks: number | undefined
    let seeMarks: number | undefined
    let totalMarks = 0

    if (nums.length >= 3) {
      cieMarks = nums[0]
      seeMarks = nums[1]
      totalMarks = nums[2]
    } else if (nums.length === 2) {
      cieMarks = nums[0]
      seeMarks = nums[1]
      totalMarks = cieMarks + seeMarks
    } else {
      totalMarks = nums[0]
    }

    const statusToken = afterCode.find((c) =>
      /^(P|F|A|AB|W|PASS|FAIL)$/i.test(c)
    )
    const status: AttemptStatus = statusToken
      ? statusToken.toUpperCase().startsWith('F')
        ? 'FAIL'
        : statusToken.toUpperCase().startsWith('A')
        ? 'ABSENT'
        : statusToken.toUpperCase().startsWith('W')
        ? 'WITHHELD'
        : 'PASS'
      : totalMarks >= 40
      ? 'PASS'
      : 'FAIL'

    const def = scheme.subjects[subjectCode]
    const rowWarnings: string[] = []
    if (!def) rowWarnings.push('Unknown subject code; confirm credits')
    if (
      cieMarks !== undefined &&
      seeMarks !== undefined &&
      cieMarks + seeMarks !== totalMarks
    ) {
      rowWarnings.push('CIE + SEE mismatch with Total')
    }

    rows.push({
      id: `pdf-${subjectCode}-${rows.length}`,
      semesterNumber:
        detectedSem ?? def?.semester ?? inferSemesterFromCode(subjectCode),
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
      confidence:
        rowWarnings.length === 0 ? 'HIGH' : nums.length >= 2 ? 'MEDIUM' : 'LOW',
      warnings: rowWarnings,
    })
  }

  if (rows.length === 0) {
    warnings.push(
      'Could not extract subject rows from PDF text layer. Scanned image PDFs require Manual Entry.'
    )
  }

  return {
    usn,
    detectedSchemeId: usn?.includes('22')
      ? '2022'
      : usn?.includes('21')
      ? '2021'
      : undefined,
    rows,
    warnings,
  }
}

export async function parseResultPdf(
  file: File,
  scheme: VtuSchemeConfig
): Promise<ParsedImportResult> {
  const buffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
  const allTokens: PdfTextToken[] = []

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p)
    const content = await page.getTextContent()
    const yOffset = (pdf.numPages - p) * 1000
    for (const item of content.items) {
      if ('str' in item && 'transform' in item) {
        allTokens.push({
          str: item.str,
          x: item.transform[4],
          y: item.transform[5] + yOffset,
        })
      }
    }
  }

  return reconstructRowsFromTokens(allTokens, scheme)
}
