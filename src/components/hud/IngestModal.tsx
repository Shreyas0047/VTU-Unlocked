import { useState } from 'react'
import { FileUp, Globe, Plus, Sparkles, Trash2, X } from 'lucide-react'
import {
  DEPARTMENTS,
  getSubjectsForDepartmentSemester,
  type VtuDepartment,
} from '@/data/branchSubjects'
import { getSchemeOrDefault } from '@/data/schemes'
import { parseResultHtml } from '@/parsers/parseResultHtml'
import { parseResultPdf } from '@/parsers/parseResultPdf'
import { useAcademicStore } from '@/store/useAcademicStore'
import type { ParsedImportRow } from '@/types/academic'

type IngestTab = 'FILE' | 'MANUAL' | 'USN'

export function IngestModal() {
  const {
    profile,
    isIngestOpen,
    setIngestOpen,
    setDepartment,
    loadDepartmentSemesterSubjects,
    importParsedRows,
    upsertCourse,
    deleteCourse,
  } = useAcademicStore()

  const [tab, setTab] = useState<IngestTab>('FILE')
  const [previewRows, setPreviewRows] = useState<ParsedImportRow[]>([])
  const [detectedUsn, setDetectedUsn] = useState<string>('')
  const [fileError, setFileError] = useState<string | null>(null)
  const [isParsing, setIsParsing] = useState(false)

  // Manual add course state
  const [semNum, setSemNum] = useState<number>(
    profile.semesters[profile.semesters.length - 1]?.semesterNumber ?? 1
  )
  const [code, setCode] = useState('')
  const [title, setTitle] = useState('')
  const [credits, setCredits] = useState(4)
  const [cie, setCie] = useState(40)
  const [see, setSee] = useState(38)

  // Live USN Proxy state
  const [usnInput, setUsnInput] = useState(profile.usn ?? '')
  const [captchaSessionId, setCaptchaSessionId] = useState<string | null>(null)
  const [captchaImg, setCaptchaImg] = useState<string | null>(null)
  const [captchaText, setCaptchaText] = useState('')
  const [usnStatus, setUsnStatus] = useState<string | null>(null)

  if (!isIngestOpen) return null

  const scheme = getSchemeOrDefault(profile.schemeId)

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return
    setFileError(null)
    setIsParsing(true)
    try {
      const lower = file.name.toLowerCase()
      const res = lower.endsWith('.pdf')
        ? await parseResultPdf(file, scheme)
        : parseResultHtml(await file.text(), scheme)

      setPreviewRows(res.rows)
      if (res.usn) setDetectedUsn(res.usn)
      if (res.warnings.length > 0 && res.rows.length === 0) {
        setFileError(res.warnings[0])
      }
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Failed to parse file.')
    } finally {
      setIsParsing(false)
    }
  }

  const handleFetchCaptcha = async () => {
    setUsnStatus('Requesting CAPTCHA from stateless proxy...')
    try {
      const resp = await fetch('/api/vtu/captcha')
      const contentType = resp.headers.get('content-type') ?? ''
      if (!contentType.includes('application/json')) {
        throw new Error('PROXY_NOT_RUNNING')
      }
      const data = await resp.json()
      if (!resp.ok) {
        throw new Error(data.detail || `HTTP ${resp.status}`)
      }
      setCaptchaSessionId(data.sessionId)
      setCaptchaImg(data.captchaImageBase64)
      setUsnStatus(null)
    } catch (err) {
      if (err instanceof Error && err.message !== 'PROXY_NOT_RUNNING') {
        setUsnStatus(err.message)
      } else {
        setUsnStatus(
          'Stateless proxy is not running on port 8000. Start it with: cd backend && uvicorn main:app --port 8000'
        )
      }
    }
  }

  const handleFetchResults = async () => {
    if (!captchaSessionId || !usnInput || !captchaText) return
    setUsnStatus('Fetching VTU results...')
    try {
      const resp = await fetch('/api/vtu/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: captchaSessionId,
          usn: usnInput.trim().toUpperCase(),
          captchaText: captchaText.trim(),
        }),
      })
      const data = await resp.json()
      if (!resp.ok) {
        throw new Error(data.detail || 'Portal returned an error')
      }
      const rows: ParsedImportRow[] = (data.courses ?? []).map(
        (c: Record<string, unknown>, idx: number) => ({
          id: `usn-${String(c.subjectCode)}-${idx}`,
          semesterNumber: Number(data.semester ?? 1),
          subjectCode: String(c.subjectCode ?? ''),
          subjectTitle: String(c.subjectTitle ?? ''),
          credits: Number(c.credits ?? 3),
          cieMarks: c.cieMarks !== undefined ? Number(c.cieMarks) : undefined,
          seeMarks: c.seeMarks !== undefined ? Number(c.seeMarks) : undefined,
          totalMarks: Number(c.totalMarks ?? 0),
          status: (c.status as ParsedImportRow['status']) ?? 'PASS',
          confidence: 'HIGH',
          warnings: [],
        })
      )
      importParsedRows(rows, { usn: data.usn, replaceExisting: false })
      setIngestOpen(false)
    } catch (err) {
      setUsnStatus(
        err instanceof Error ? err.message : 'Failed to fetch live results.'
      )
    }
  }

  const activeDept: VtuDepartment = profile.department ?? 'CSE'
  const catalogSubjects = getSubjectsForDepartmentSemester(activeDept, semNum)
  const activeSemObj = profile.semesters.find((s) => s.semesterNumber === semNum)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Import or Edit VTU Marks"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="flex max-h-[90svh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-white/15 bg-[#111114] text-white shadow-2xl sm:rounded-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#f6d400]">
              Marks Ingestion
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIngestOpen(false)}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1 border-b border-white/10 bg-[#0d0d0d] p-1.5">
          {[
            { id: 'FILE' as const, label: 'PDF / HTML Upload' },
            { id: 'MANUAL' as const, label: 'Manual Grid' },
            { id: 'USN' as const, label: 'Live USN Proxy' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] rounded-lg px-2 text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-[#f6d400] text-[#0d0d0d]'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {tab === 'FILE' && (
            <div className="space-y-4">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/20 bg-[#0d0d0d] p-6 text-center transition hover:border-[#f6d400]">
                <FileUp className="h-8 w-8 text-[#f6d400]" />
                <span className="mt-2 text-sm font-bold">
                  {isParsing
                    ? 'Parsing document locally...'
                    : 'Drop VTU Result PDF or saved HTML file'}
                </span>
                <span className="mt-1 text-xs text-white/55">
                  Processed 100% in your browser · Never uploaded
                </span>
                <input
                  type="file"
                  accept=".pdf,.html,.htm"
                  className="hidden"
                  onChange={(e) => void handleFileChange(e.target.files?.[0])}
                />
              </label>

              {fileError && (
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
                  {fileError}
                </div>
              )}

              {previewRows.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-white/80">
                      Detected {previewRows.length} subjects
                      {detectedUsn ? ` · USN: ${detectedUsn}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        importParsedRows(previewRows, {
                          usn: detectedUsn || undefined,
                          replaceExisting: true,
                        })
                        setIngestOpen(false)
                      }}
                      className="rounded-lg bg-[#f6d400] px-4 py-2 text-xs font-bold text-[#0d0d0d]"
                    >
                      Save to Workspace
                    </button>
                  </div>

                  {/* Mobile-friendly verification cards */}
                  <div className="space-y-2">
                    {previewRows.map((row, idx) => (
                      <div
                        key={row.id}
                        className={`grid grid-cols-2 gap-2 rounded-xl border p-3 text-xs sm:grid-cols-6 ${
                          row.warnings.length > 0
                            ? 'border-amber-400/50 bg-amber-400/10'
                            : 'border-white/10 bg-[#0d0d0d]'
                        }`}
                      >
                        <div className="font-mono font-bold text-[#f6d400]">
                          {row.subjectCode}
                        </div>
                        <div className="truncate text-white/80 sm:col-span-2">
                          {row.subjectTitle}
                        </div>
                        <div>
                          <label className="text-[10px] text-white/50">Sem </label>
                          <input
                            type="number"
                            min={1}
                            max={8}
                            value={row.semesterNumber}
                            onChange={(e) => {
                              const next = [...previewRows]
                              next[idx] = {
                                ...row,
                                semesterNumber: Number(e.target.value),
                              }
                              setPreviewRows(next)
                            }}
                            className="w-12 rounded border border-white/15 bg-[#141417] px-1.5 py-0.5 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-white/50">Cr </label>
                          <input
                            type="number"
                            min={0}
                            max={12}
                            value={row.credits}
                            onChange={(e) => {
                              const next = [...previewRows]
                              next[idx] = { ...row, credits: Number(e.target.value) }
                              setPreviewRows(next)
                            }}
                            className="w-12 rounded border border-white/15 bg-[#141417] px-1.5 py-0.5 font-mono"
                          />
                        </div>
                        <div className="font-mono font-bold tabular-nums">
                          {row.totalMarks}/100 ({row.status})
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'MANUAL' && (
            <div className="space-y-4">
              {/* Department + Auto-Populate Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0d0d0d] p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="font-mono text-xs text-white/70">
                    Department:
                  </label>
                  <select
                    aria-label="Department"
                    value={activeDept}
                    onChange={(e) => setDepartment(e.target.value as VtuDepartment)}
                    className="rounded-lg border border-white/15 bg-[#141417] px-2.5 py-1.5 font-mono text-xs font-semibold text-white"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => loadDepartmentSemesterSubjects(activeDept, semNum)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#f6d400] px-3 py-1.5 text-xs font-bold text-[#0d0d0d] transition hover:brightness-105"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Auto-Load {activeDept} Sem {semNum} Subjects
                </button>
              </div>

              {/* Semester Picker */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-white/65">Semester:</span>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSemNum(n)}
                    className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold ${
                      semNum === n
                        ? 'bg-[#f6d400] text-[#0d0d0d]'
                        : 'border border-white/10 bg-[#0d0d0d] text-white/70'
                    }`}
                  >
                    S{n}
                  </button>
                ))}
              </div>

              {/* Quick Subject Autocomplete Picker or Custom Add */}
              {catalogSubjects.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Pick Subject from Department Catalog"
                    defaultValue=""
                    onChange={(e) => {
                      const found = catalogSubjects.find(
                        (s) => s.code === e.target.value
                      )
                      if (!found) return
                      setCode(found.code)
                      setTitle(found.title)
                      setCredits(found.credits)
                    }}
                    className="w-full rounded-xl border border-white/15 bg-[#0d0d0d] px-3 py-2 font-mono text-xs text-white"
                  >
                    <option value="">
                      + Pick a {activeDept} Sem {semNum} subject (auto-fills credits)...
                    </option>
                    {catalogSubjects.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} — {s.title} ({s.credits} Cr)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Add Course Form */}
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#0d0d0d] p-3 sm:grid-cols-6">
                <input
                  placeholder="Code (BCS501)"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="rounded-lg border border-white/15 bg-[#141417] px-2.5 py-2 font-mono text-xs"
                />
                <input
                  placeholder="Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="rounded-lg border border-white/15 bg-[#141417] px-2.5 py-2 text-xs sm:col-span-2"
                />
                <input
                  type="number"
                  min={0}
                  max={12}
                  value={credits}
                  onChange={(e) => setCredits(Number(e.target.value))}
                  aria-label="Credits"
                  className="rounded-lg border border-white/15 bg-[#141417] px-2.5 py-2 font-mono text-xs"
                />
                <div className="flex gap-1">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={cie}
                    onChange={(e) => setCie(Number(e.target.value))}
                    aria-label="CIE"
                    className="w-1/2 rounded-lg border border-white/15 bg-[#141417] px-2 py-2 font-mono text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={see}
                    onChange={(e) => setSee(Number(e.target.value))}
                    aria-label="SEE"
                    className="w-1/2 rounded-lg border border-white/15 bg-[#141417] px-2 py-2 font-mono text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!code.trim()) return
                    upsertCourse(semNum, {
                      id: `manual-${semNum}-${code.trim()}-${Date.now()}`,
                      subjectCode: code.trim().toUpperCase(),
                      subjectTitle: title.trim() || code.trim().toUpperCase(),
                      credits,
                      cieMarks: cie,
                      seeMarks: see,
                      totalMarks: Math.min(100, cie + see),
                    })
                    setCode('')
                    setTitle('')
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#f6d400] px-3 py-2 text-xs font-bold text-[#0d0d0d]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>

              {/* Inline Editable Subject Cards for Selected Semester */}
              <div className="space-y-2">
                {(activeSemObj?.courses ?? []).map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0d0d0d] px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-mono font-bold text-[#f6d400]">
                        {c.subjectCode}
                      </span>{' '}
                      <span className="text-white/80">{c.subjectTitle}</span>
                      <span className="ml-2 font-mono text-[11px] text-white/50">
                        ({c.credits} Cr)
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <label className="text-[10px] text-white/50">CIE</label>
                      <input
                        type="number"
                        min={0}
                        max={c.maxCie ?? 100}
                        value={c.cieMarks ?? 0}
                        onChange={(e) => {
                          const nextCie = Number(e.target.value)
                          const nextSee = c.seeMarks ?? 0
                          upsertCourse(semNum, {
                            ...c,
                            cieMarks: nextCie,
                            totalMarks: Math.min(100, nextCie + nextSee),
                          })
                        }}
                        className="w-14 rounded border border-white/15 bg-[#141417] px-1.5 py-1 text-xs text-white"
                      />
                      {(c.maxSee ?? 50) > 0 && (
                        <>
                          <label className="text-[10px] text-white/50">SEE</label>
                          <input
                            type="number"
                            min={0}
                            max={c.maxSee ?? 50}
                            value={c.seeMarks ?? 0}
                            onChange={(e) => {
                              const nextSee = Number(e.target.value)
                              const nextCie = c.cieMarks ?? 0
                              upsertCourse(semNum, {
                                ...c,
                                seeMarks: nextSee,
                                totalMarks: Math.min(100, nextCie + nextSee),
                              })
                            }}
                            className="w-14 rounded border border-white/15 bg-[#141417] px-1.5 py-1 text-xs text-white"
                          />
                        </>
                      )}
                      <span className="w-12 text-right font-bold text-[#f6d400]">
                        ={c.totalMarks}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteCourse(semNum, c.id)}
                        aria-label={`Delete ${c.subjectCode}`}
                        className="text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'USN' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/10 bg-[#0d0d0d] p-4 text-xs text-white/75">
                <div className="flex items-center gap-2 font-mono font-bold text-[#f6d400]">
                  <Globe className="h-4 w-4" />
                  Stateless VTU Portal Proxy
                </div>
                <p className="mt-1">
                  Your USN and CAPTCHA are forwarded ephemerally and never logged or stored.
                  If the portal is down, use PDF/HTML upload above.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  placeholder="Enter USN (e.g., 1RV22CS042)"
                  value={usnInput}
                  onChange={(e) => setUsnInput(e.target.value.toUpperCase())}
                  className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-[#0d0d0d] px-3 font-mono text-xs uppercase text-white"
                />
                <button
                  type="button"
                  onClick={() => void handleFetchCaptcha()}
                  className="min-h-[42px] rounded-xl border border-[#f6d400] px-4 text-xs font-bold text-[#f6d400]"
                >
                  Load CAPTCHA
                </button>
              </div>

              {captchaImg && (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#0d0d0d] p-3">
                  <img
                    src={captchaImg}
                    alt="VTU CAPTCHA"
                    onError={() => {
                      setCaptchaImg(null)
                      setUsnStatus(
                        'CAPTCHA image failed to decode. Click Load CAPTCHA again or use PDF/HTML upload.'
                      )
                    }}
                    className="h-12 rounded bg-white p-1"
                  />
                  <input
                    placeholder="Type CAPTCHA"
                    value={captchaText}
                    onChange={(e) => setCaptchaText(e.target.value)}
                    className="min-h-[40px] flex-1 rounded-lg border border-white/15 bg-[#141417] px-3 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void handleFetchResults()}
                    className="min-h-[40px] rounded-lg bg-[#f6d400] px-4 text-xs font-bold text-[#0d0d0d]"
                  >
                    Fetch Marks
                  </button>
                </div>
              )}

              {usnStatus && (
                <div className="rounded-xl border border-amber-400/35 bg-amber-400/10 p-3 font-mono text-xs text-amber-200">
                  {usnStatus}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
