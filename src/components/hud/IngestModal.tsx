import { useEffect, useState } from 'react'
import { FileUp, ListPlus, Plus, Trash2, X } from 'lucide-react'
import {
  DEPARTMENTS,
  getSubjectsForDepartmentSemester,
  type FirstYearCycle,
  type VtuDepartment,
} from '@/data/branchSubjects'
import { getSchemeOrDefault } from '@/data/schemes'
import { calculateSemesterSgpa } from '@/engine/gpaCalculator'
import { parseResultHtml } from '@/parsers/parseResultHtml'
import { useAcademicStore } from '@/store/useAcademicStore'
import type { ParsedImportRow } from '@/types/academic'

type IngestTab = 'FILE' | 'MANUAL'

export function IngestModal() {
  const {
    profile,
    isIngestOpen,
    setIngestOpen,
    setUsn,
    setDepartment,
    setActiveSemester,
    loadDepartmentSemesterSubjects,
    fillPendingSemesterMarks,
    importParsedRows,
    upsertCourse,
    deleteCourse,
  } = useAcademicStore()

  const [tab, setTab] = useState<IngestTab>('FILE')
  const [usnDraft, setUsnDraft] = useState(profile.usn ?? '')
  const [cycle, setCycle] = useState<FirstYearCycle>('PHYSICS')
  const [entryMode, setEntryMode] = useState<'SPLIT' | 'TOTAL'>('SPLIT')
  const [previewRows, setPreviewRows] = useState<ParsedImportRow[]>([])
  const [detectedUsn, setDetectedUsn] = useState<string>('')
  const [fileError, setFileError] = useState<string | null>(null)
  const [isParsing, setIsParsing] = useState(false)

  useEffect(() => {
    if (isIngestOpen) {
      setUsnDraft(profile.usn ?? '')
    }
  }, [isIngestOpen, profile.usn])

  // Manual add course state
  const [semNum, setSemNum] = useState<number>(
    profile.semesters[profile.semesters.length - 1]?.semesterNumber ?? 1
  )
  const [code, setCode] = useState('')
  const [title, setTitle] = useState('')
  const [credits, setCredits] = useState(4)
  const [cie, setCie] = useState(40)
  const [see, setSee] = useState(38)

  if (!isIngestOpen) return null

  const scheme = getSchemeOrDefault(profile.schemeId)

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return
    setFileError(null)
    setIsParsing(true)
    try {
      const lower = file.name.toLowerCase()
      const res = lower.endsWith('.pdf')
        ? await (await import('@/parsers/parseResultPdf')).parseResultPdf(file, scheme)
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

  const activeDept: VtuDepartment = profile.department ?? 'CSE'
  const catalogSubjects = getSubjectsForDepartmentSemester(activeDept, semNum, {
    schemeId: profile.schemeId,
    cycle,
  })
  const activeSemObj = profile.semesters.find((s) => s.semesterNumber === semNum)
  const liveSemPreview = calculateSemesterSgpa(
    activeSemObj?.courses ?? [],
    scheme,
    semNum
  )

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
        <div className="grid grid-cols-2 gap-1 border-b border-white/10 bg-[#0d0d0d] p-1.5">
          {[
            { id: 'FILE' as const, label: 'PDF / HTML Upload' },
            { id: 'MANUAL' as const, label: 'Manual Marks Grid' },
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

              {previewRows.length > 0 && (() => {
                const reviewCount = previewRows.filter(
                  (r) => r.warnings.length > 0
                ).length
                const matchedCount = previewRows.length - reviewCount
                return (
                <div className="space-y-3">
                  {/* Import Summary Banner */}
                  <div
                    className={`rounded-xl border px-3 py-2 font-mono text-xs ${
                      reviewCount > 0
                        ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
                        : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                    }`}
                  >
                    {reviewCount > 0
                      ? `${matchedCount} matched automatically · ${reviewCount} highlighted in amber need credit/marks check`
                      : `All ${matchedCount} subjects matched scheme credits cleanly`}
                  </div>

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
                )
              })()}
            </div>
          )}

          {tab === 'MANUAL' && (
            <div className="space-y-4">
              {/* USN + Department + Auto-Populate Bar */}
              <div className="grid gap-3 rounded-xl border border-white/10 bg-[#0d0d0d] p-3 sm:grid-cols-12 sm:items-center">
                <div className="sm:col-span-5">
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-white/55">
                    USN (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., 1XX22CS001"
                    value={usnDraft}
                    onChange={(e) => setUsnDraft(e.target.value.toUpperCase())}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#141417] px-2.5 py-1.5 font-mono text-xs uppercase text-white placeholder:text-white/30"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-white/55">
                    Department
                  </label>
                  <select
                    aria-label="Department"
                    value={activeDept}
                    onChange={(e) => setDepartment(e.target.value as VtuDepartment)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#141417] px-2.5 py-1.5 font-mono text-xs font-semibold text-white"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3 sm:self-end">
                  <button
                    type="button"
                    onClick={() =>
                      loadDepartmentSemesterSubjects(activeDept, semNum, cycle)
                    }
                    className="inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#f6d400] px-3 py-1.5 text-xs font-bold text-[#0d0d0d] transition hover:brightness-105"
                  >
                    <ListPlus className="h-3.5 w-3.5" />
                    Load S{semNum} Subjects
                  </button>
                </div>
              </div>

              {/* 1st Year Cycle Selector (Sem 1 & 2) */}
              {semNum <= 2 && (
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="text-white/65">1st Year Cycle:</span>
                  {(['PHYSICS', 'CHEMISTRY'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCycle(c)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        cycle === c
                          ? 'bg-[#f6d400] text-[#0d0d0d]'
                          : 'border border-white/15 bg-[#0d0d0d] text-white/70'
                      }`}
                    >
                      {c === 'PHYSICS' ? 'Physics Cycle' : 'Chemistry Cycle'}
                    </button>
                  ))}
                </div>
              )}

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

              {/* Entry Mode Toggle & Quick-Fill Pending */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-white/65">
                    Input Mode:
                  </span>
                  <div className="inline-flex rounded-lg border border-white/15 bg-[#0d0d0d] p-0.5 font-mono text-[11px]">
                    <button
                      type="button"
                      onClick={() => setEntryMode('SPLIT')}
                      className={`rounded-md px-2.5 py-1 font-bold transition ${
                        entryMode === 'SPLIT'
                          ? 'bg-[#f6d400] text-[#0d0d0d]'
                          : 'text-white/70'
                      }`}
                    >
                      CIE + SEE
                    </button>
                    <button
                      type="button"
                      onClick={() => setEntryMode('TOTAL')}
                      className={`rounded-md px-2.5 py-1 font-bold transition ${
                        entryMode === 'TOTAL'
                          ? 'bg-[#f6d400] text-[#0d0d0d]'
                          : 'text-white/70'
                      }`}
                    >
                      Total Only
                    </button>
                  </div>
                </div>

                {(activeSemObj?.courses ?? []).some((c) => c.status === 'PENDING') && (
                  <div className="flex items-center gap-1.5 font-mono text-[11px]">
                    <span className="text-white/55">Fill pending:</span>
                    {[65, 75, 85].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => fillPendingSemesterMarks(semNum, preset)}
                        className="rounded-md border border-white/15 bg-[#0d0d0d] px-2 py-1 font-bold text-[#f6d400] hover:border-[#f6d400]"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Inline Editable Subject Cards for Selected Semester */}
              <div className="space-y-2">
                {(activeSemObj?.courses ?? []).map((c) => {
                  const maxCie = c.maxCie ?? scheme.defaultMaxCie
                  const maxSee = c.maxSee ?? scheme.defaultMaxSee
                  const minCie = Math.ceil((scheme.passingRules.minCiePercent / 100) * maxCie)
                  const minSee = Math.ceil((scheme.passingRules.minSeePercent / 100) * maxSee)
                  const cieLow =
                    c.status !== 'PENDING' &&
                    c.cieMarks !== undefined &&
                    c.cieMarks < minCie
                  const seeLow =
                    c.status !== 'PENDING' &&
                    maxSee > 0 &&
                    c.seeMarks !== undefined &&
                    c.seeMarks < minSee

                  return (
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
                        {entryMode === 'TOTAL' ? (
                          <>
                            <label className="text-[10px] text-white/50">Total</label>
                            <input
                              type="number"
                              inputMode="numeric"
                              enterKeyHint="next"
                              min={0}
                              max={100}
                              placeholder="—"
                              onFocus={(e) => e.currentTarget.select()}
                              value={c.status === 'PENDING' ? '' : c.totalMarks}
                              onChange={(e) => {
                                const total = Math.max(
                                  0,
                                  Math.min(100, Number(e.target.value))
                                )
                                upsertCourse(semNum, {
                                  ...c,
                                  cieMarks: undefined,
                                  seeMarks: undefined,
                                  totalMarks: total,
                                  status: undefined,
                                })
                              }}
                              className="min-h-[40px] w-16 rounded-lg border border-white/15 bg-[#141417] px-2 py-1 text-center text-xs text-white"
                            />
                          </>
                        ) : (
                          <>
                            <label
                              className="text-[10px] text-white/50"
                              title="Continuous Internal Evaluation (Internals)"
                            >
                              CIE
                            </label>
                            <input
                              type="number"
                              inputMode="numeric"
                              enterKeyHint="next"
                              min={0}
                              max={maxCie}
                              placeholder="—"
                              onFocus={(e) => e.currentTarget.select()}
                              value={
                                c.status === 'PENDING' && c.cieMarks === undefined
                                  ? ''
                                  : c.cieMarks ?? 0
                              }
                              onChange={(e) => {
                                const nextCie = Number(e.target.value)
                                const nextSee = c.seeMarks ?? 0
                                upsertCourse(semNum, {
                                  ...c,
                                  cieMarks: nextCie,
                                  status: undefined,
                                  totalMarks: Math.min(100, nextCie + nextSee),
                                })
                              }}
                              className={`min-h-[40px] w-14 rounded-lg border bg-[#141417] px-1.5 py-1 text-center text-xs text-white ${
                                cieLow ? 'border-rose-500 text-rose-300' : 'border-white/15'
                              }`}
                            />
                            {maxSee > 0 && (
                              <>
                                <label
                                  className="text-[10px] text-white/50"
                                  title="Semester End Examination (External)"
                                >
                                  SEE
                                </label>
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  enterKeyHint="next"
                                  min={0}
                                  max={maxSee}
                                  placeholder="—"
                                  onFocus={(e) => e.currentTarget.select()}
                                  value={
                                    c.status === 'PENDING' && c.seeMarks === undefined
                                      ? ''
                                      : c.seeMarks ?? 0
                                  }
                                  onChange={(e) => {
                                    const nextSee = Number(e.target.value)
                                    const nextCie = c.cieMarks ?? 0
                                    upsertCourse(semNum, {
                                      ...c,
                                      seeMarks: nextSee,
                                      status: undefined,
                                      totalMarks: Math.min(100, nextCie + nextSee),
                                    })
                                  }}
                                  className={`min-h-[40px] w-14 rounded-lg border bg-[#141417] px-1.5 py-1 text-center text-xs text-white ${
                                    seeLow ? 'border-rose-500 text-rose-300' : 'border-white/15'
                                  }`}
                                />
                              </>
                            )}
                          </>
                        )}
                        <span className="w-10 text-right font-bold text-[#f6d400]">
                          {c.status === 'PENDING' ? '—' : `=${c.totalMarks}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteCourse(semNum, c.id)}
                          aria-label={`Delete ${c.subjectCode}`}
                          className="p-1 text-rose-400 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Live SGPA Preview & Submit Button for Manual Marks */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <span className="text-white/60">
                    {(activeSemObj?.courses ?? []).length} subjects
                  </span>
                  {liveSemPreview.registeredCredits > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#f6d400]/35 bg-[#f6d400]/10 px-2.5 py-1 font-bold tabular-nums text-[#f6d400]">
                      Sem {semNum} SGPA: {liveSemPreview.displaySgpa.toFixed(2)}
                      <span className="text-white/65 font-normal">
                        ({liveSemPreview.earnedCredits}/{liveSemPreview.registeredCredits} Cr)
                      </span>
                      {liveSemPreview.activeBacklogs > 0 && (
                        <span className="text-rose-400">
                          · {liveSemPreview.activeBacklogs} backlog
                        </span>
                      )}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (usnDraft.trim()) {
                      setUsn(usnDraft)
                    }
                    setActiveSemester(semNum)
                    setIngestOpen(false)
                  }}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#f6d400] px-5 py-2 text-xs font-extrabold text-[#0d0d0d] shadow-md transition hover:brightness-105"
                >
                  Save &amp; View Sem {semNum} Results
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
