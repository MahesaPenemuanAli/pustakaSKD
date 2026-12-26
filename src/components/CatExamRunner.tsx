'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  HelpCircle,
  Loader2,
  Lock,
  Send,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import { cn, formatDuration } from '@/lib/utils';
import { SKD_CONFIG } from '@/lib/skd';
import type { OptionKey, QuestionCategory, QuestionImage } from '@/db/schema';

interface ExamOption {
  key: OptionKey;
  text: string;
  score?: number;
  images?: QuestionImage[];
}

interface ExamQuestion {
  id: number;
  category: QuestionCategory;
  subtopic: string;
  difficulty: string;
  questionText: string;
  questionImages?: QuestionImage[];
  options: ExamOption[];
  correctOption?: OptionKey | null;
  explanation?: string;
}

function isRedundantOptionLabel(opt: ExamOption): boolean {
  const hasImgs = Boolean(opt.images && opt.images.length > 0);
  if (!hasImgs) return false;
  const t = opt.text.trim().toUpperCase();
  return t === '' || t === opt.key || t === `PILIHAN ${opt.key}`;
}

interface AttemptData {
  id: number;
  mode: 'TRYOUT_SKD' | 'LATIHAN';
  title: string;
  status: 'IN_PROGRESS' | 'COMPLETED';
  durationSeconds: number;
  startedAt: string;
  finishedAt: string | null;
  questionIds: number[];
  answers: Record<string, OptionKey>;
  flaggedIds: number[];
  scoreTwk: number;
  scoreTiu: number;
  scoreTkp: number;
  totalScore: number;
  isPassed: boolean;
}

interface PackageInfo {
  id: number;
  title: string;
  passingScore: number | null;
  showInstantExplanation: boolean;
}

export function CatExamRunner({ attemptId }: { attemptId: number }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<AttemptData | null>(null);
  const [packageInfo, setPackageInfo] = useState<PackageInfo | null>(null);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const [flagged, setFlagged] = useState<number[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmModal, setConfirmModal] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'ALL' | 'WRONG' | 'CORRECT' | 'UNANSWERED'>('ALL');
  const [matrixCategory, setMatrixCategory] = useState<'ALL' | QuestionCategory>('ALL');
  const [zoomedImage, setZoomedImage] = useState<QuestionImage | null>(null);

  const autoSubmittedRef = useRef(false);

  const loadAttempt = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/attempts/${attemptId}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal memuat lembar ujian.');
        setLoading(false);
        return;
      }
      setAttempt(data.attempt);
      setPackageInfo(data.packageInfo);
      setQuestions(data.questions || []);
      setAnswers(data.attempt.answers || {});
      setFlagged(data.attempt.flaggedIds || []);

      if (data.attempt.status === 'IN_PROGRESS') {
        const elapsed = Math.floor(
          (Date.now() - new Date(data.attempt.startedAt).getTime()) / 1000
        );
        setRemainingSeconds(Math.max(0, data.attempt.durationSeconds - elapsed));
      }
      setLoading(false);
    } catch {
      setError('Kesalahan jaringan saat memuat sesi ujian.');
      setLoading(false);
    }
  }, [attemptId]);

  useEffect(() => {
    loadAttempt();
  }, [loadAttempt]);

  const handleSubmitExam = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setConfirmModal(false);
    try {
      const res = await fetch(`/api/attempts/${attemptId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      });
      if (res.ok) {
        await loadAttempt();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } finally {
      setSubmitting(false);
    }
  }, [attemptId, answers, loadAttempt, submitting]);

  // Countdown timer
  useEffect(() => {
    if (!attempt || attempt.status !== 'IN_PROGRESS') return;

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            handleSubmitExam();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [attempt, handleSubmitExam]);

  const persistProgress = useCallback(
    async (nextAnswers: Record<string, OptionKey>, nextFlagged: number[]) => {
      setSaving(true);
      try {
        await fetch(`/api/attempts/${attemptId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answers: nextAnswers, flaggedIds: nextFlagged }),
        });
      } finally {
        setSaving(false);
      }
    },
    [attemptId]
  );

  const currentQuestion = questions[currentIndex];

  const handleSelectOption = useCallback(
    (key: OptionKey) => {
      if (!currentQuestion || attempt?.status !== 'IN_PROGRESS') return;
      const qId = String(currentQuestion.id);

      // Pada mode LATIHAN, jawaban yang sudah diklik langsung terkunci dan tidak dapat diubah lagi
      if (attempt.mode === 'LATIHAN' && answers[qId]) {
        return;
      }

      const nextAnswers = { ...answers, [qId]: key };
      const nextFlagged =
        attempt.mode === 'LATIHAN'
          ? flagged.filter((f) => f !== currentQuestion.id)
          : flagged;

      setAnswers(nextAnswers);
      if (attempt.mode === 'LATIHAN' && flagged.includes(currentQuestion.id)) {
        setFlagged(nextFlagged);
      }
      persistProgress(nextAnswers, nextFlagged);
    },
    [answers, attempt?.mode, attempt?.status, currentQuestion, flagged, persistProgress]
  );

  const handleToggleFlag = useCallback(() => {
    if (!currentQuestion || attempt?.status !== 'IN_PROGRESS') return;
    if (attempt.mode === 'LATIHAN' && answers[String(currentQuestion.id)]) return;
    const id = currentQuestion.id;
    const nextFlagged = flagged.includes(id)
      ? flagged.filter((f) => f !== id)
      : [...flagged, id];
    setFlagged(nextFlagged);
    persistProgress(answers, nextFlagged);
  }, [answers, attempt?.mode, attempt?.status, currentQuestion, flagged, persistProgress]);

  // Keyboard shortcuts (A-E, Left/Right, R)
  useEffect(() => {
    if (!attempt || attempt.status !== 'IN_PROGRESS' || confirmModal) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const upper = e.key.toUpperCase();
      if (['A', 'B', 'C', 'D', 'E'].includes(upper)) {
        handleSelectOption(upper as OptionKey);
      } else if (e.key === 'ArrowRight') {
        setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (upper === 'R') {
        handleToggleFlag();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [attempt, confirmModal, handleSelectOption, handleToggleFlag, questions.length]);

  const answeredCount = Object.keys(answers).length;
  const unansweredCount = Math.max(0, questions.length - answeredCount);

  const matrixIndices = useMemo(() => {
    return questions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q }) => matrixCategory === 'ALL' || q.category === matrixCategory);
  }, [questions, matrixCategory]);

  if (loading) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 text-ink-500">
        <Loader2 className="h-6 w-6 animate-spin text-garuda-600" />
        <p className="font-mono text-xs">Memuat lembar ujian CAT...</p>
      </div>
    );
  }

  if (error || !attempt) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-sm font-semibold text-garuda-700">{error || 'Sesi tidak ditemukan.'}</p>
        <Link href="/" className="mt-4 inline-block text-xs font-semibold text-ink-900 underline">
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  // COMPLETED VIEW: KARTU HASIL SKD & PEMBAHASAN
  if (attempt.status === 'COMPLETED') {
    const filteredReview = questions
      .map((q, idx) => {
        const chosen = answers[String(q.id)];
        const chosenOpt = q.options.find((o) => o.key === chosen);
        const isCorrect =
          q.category === 'TKP'
            ? (chosenOpt?.score ?? 0) === 5
            : Boolean(chosen && chosen === q.correctOption);
        return { q, idx, chosen, chosenOpt, isCorrect };
      })
      .filter((item) => {
        if (reviewFilter === 'WRONG') return Boolean(item.chosen) && !item.isCorrect;
        if (reviewFilter === 'CORRECT') return item.isCorrect;
        if (reviewFilter === 'UNANSWERED') return !item.chosen;
        return true;
      });

    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-600 hover:text-ink-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Beranda
          </Link>
          <span className="font-mono text-xs text-ink-500">ID Sesi #{attempt.id}</span>
        </div>

        {/* Official Score Report Card */}
        <section className="mt-5 rounded-lg border border-paper-300 bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-paper-200 pb-6 sm:flex-row sm:items-center">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-ink-500">
                Kartu Hasil Evaluasi
              </p>
              <h1 className="mt-1 font-serif text-2xl font-medium text-ink-950 sm:text-3xl">
                {attempt.title}
              </h1>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="font-mono text-[11px] uppercase text-ink-500">Total Skor</p>
                <p className="font-mono text-3xl font-bold text-ink-950 tabular-nums">
                  {attempt.totalScore}
                  <span className="text-sm font-normal text-ink-400">
                    /{questions.length * 5}
                  </span>
                </p>
              </div>
              <div
                className={cn(
                  'rounded-md border px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider',
                  attempt.isPassed
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-garuda-200 bg-garuda-50 text-garuda-700'
                )}
              >
                {attempt.isPassed ? 'MEMENUHI AMBANG BATAS' : 'BELUM MEMENUHI'}
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              {
                code: 'TWK',
                name: 'Wawasan Kebangsaan',
                score: attempt.scoreTwk,
                nab: SKD_CONFIG.PASSING_GRADE.TWK,
                max: SKD_CONFIG.MAX_SCORE.TWK,
              },
              {
                code: 'TIU',
                name: 'Intelegensi Umum',
                score: attempt.scoreTiu,
                nab: SKD_CONFIG.PASSING_GRADE.TIU,
                max: SKD_CONFIG.MAX_SCORE.TIU,
              },
              {
                code: 'TKP',
                name: 'Karakteristik Pribadi',
                score: attempt.scoreTkp,
                nab: SKD_CONFIG.PASSING_GRADE.TKP,
                max: SKD_CONFIG.MAX_SCORE.TKP,
              },
            ].map((s) => {
              const passedSub = s.score >= s.nab;
              return (
                <div
                  key={s.code}
                  className="rounded-md border border-paper-200 bg-paper-50 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-ink-900">{s.code}</span>
                    {attempt.mode === 'TRYOUT_SKD' ? (
                      <span
                        className={cn(
                          'font-mono text-[10px] font-semibold',
                          passedSub ? 'text-emerald-700' : 'text-garuda-700'
                        )}
                      >
                        {passedSub ? 'LULUS' : 'KURANG'} (NAB {s.nab})
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-ink-500">{s.name}</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-ink-950 tabular-nums">
                    {s.score}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pembahasan Section */}
        <section className="mt-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="font-serif text-xl font-medium text-ink-950">
              Pembahasan Soal ({filteredReview.length} ditampilkan)
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['ALL', 'Semua'],
                  ['WRONG', 'Salah / Belum Maks'],
                  ['CORRECT', 'Benar / Poin 5'],
                  ['UNANSWERED', 'Kosong'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setReviewFilter(key)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                    reviewFilter === key
                      ? 'bg-ink-950 text-white'
                      : 'border border-paper-300 bg-white text-ink-700 hover:bg-paper-50'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {filteredReview.map(({ q, idx, chosen, chosenOpt, isCorrect }) => (
              <article
                key={q.id}
                className="rounded-lg border border-paper-300 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="rounded bg-ink-950 px-2 py-0.5 font-semibold text-white">
                      No. {idx + 1}
                    </span>
                    <span className="rounded bg-paper-200 px-2 py-0.5 font-semibold text-ink-800">
                      {q.category}
                    </span>
                    <span className="text-ink-500">{q.subtopic}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-xs font-semibold">
                    {!chosen ? (
                      <span className="text-ink-400">Tidak dijawab (0 poin)</span>
                    ) : isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        +{chosenOpt?.score ?? 5} Poin
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-garuda-700">
                        <XCircle className="h-4 w-4" />
                        +{chosenOpt?.score ?? 0} Poin
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-ink-950 whitespace-pre-line">
                  {q.questionText}
                </p>

                {q.questionImages && q.questionImages.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {q.questionImages.map((img, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setZoomedImage(img)}
                        className="group relative overflow-hidden rounded-md border border-paper-300 bg-white p-2 transition hover:border-ink-500"
                        title="Klik untuk memperbesar gambar"
                      >
                        <img
                          src={img.url}
                          alt={img.alt || `Gambar soal ${idx + 1}`}
                          className="max-h-56 w-auto max-w-full object-contain"
                        />
                        <span className="absolute right-1.5 top-1.5 rounded bg-ink-950/75 p-1 text-white opacity-0 transition group-hover:opacity-100">
                          <ZoomIn className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    ))}
                  </div>
                ) : null}

                <div className="mt-4 space-y-2">
                  {q.options.map((opt) => {
                    const isPicked = chosen === opt.key;
                    const isBest =
                      q.category === 'TKP' ? opt.score === 5 : opt.key === q.correctOption;
                    const optImages = opt.images || [];
                    const hideText = isRedundantOptionLabel(opt);

                    return (
                      <div
                        key={opt.key}
                        className={cn(
                          'flex items-start justify-between gap-3 rounded-md border px-3.5 py-2.5 text-xs sm:text-sm',
                          isBest
                            ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
                            : isPicked
                              ? 'border-garuda-200 bg-garuda-50/80 text-garuda-900'
                              : 'border-paper-200 bg-paper-50/40 text-ink-700'
                        )}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="font-mono font-bold">{opt.key}.</span>
                          <div className="space-y-2">
                            {!hideText ? <span>{opt.text}</span> : null}
                            {optImages.length > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {optImages.map((img, imgIdx) => (
                                  <button
                                    key={imgIdx}
                                    type="button"
                                    onClick={() => setZoomedImage(img)}
                                    className="rounded border border-paper-300 bg-white p-1.5 hover:border-ink-500"
                                    title="Klik untuk memperbesar"
                                  >
                                    <img
                                      src={img.url}
                                      alt={img.alt || `Gambar opsi ${opt.key}`}
                                      className="max-h-28 w-auto max-w-[200px] object-contain"
                                    />
                                  </button>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 font-mono text-[11px]">
                          {isPicked ? (
                            <span className="rounded bg-ink-900 px-1.5 py-0.5 text-[10px] text-white">
                              Pilihan Anda
                            </span>
                          ) : null}
                          {q.category === 'TKP' ? (
                            <span className="font-semibold">{opt.score} pt</span>
                          ) : isBest ? (
                            <span className="font-semibold text-emerald-700">Kunci</span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {q.explanation ? (
                  <div className="mt-4 rounded-md border-l-2 border-ink-900 bg-paper-50 px-4 py-3 text-xs leading-relaxed text-ink-700">
                    <strong className="text-ink-950">Pembahasan: </strong>
                    {q.explanation}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </section>

        {zoomedImage ? (
          <div
            onClick={() => setZoomedImage(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/80 p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] max-w-4xl overflow-auto rounded-lg bg-white p-4 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setZoomedImage(null)}
                className="absolute right-3 top-3 rounded-md bg-ink-950 p-1.5 text-white hover:bg-ink-700"
                aria-label="Tutup gambar"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={zoomedImage.url}
                alt={zoomedImage.alt || 'Pratinjau gambar'}
                className="max-h-[82vh] w-auto object-contain"
              />
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  // IN_PROGRESS VIEW: CAT BKN SPLIT-PANE INTERFACE
  const isWarningTime = remainingSeconds <= 600 && remainingSeconds > 180;
  const isCriticalTime = remainingSeconds <= 180;
  const currentSelected = currentQuestion ? answers[String(currentQuestion.id)] : undefined;
  const isCurrentFlagged = currentQuestion ? flagged.includes(currentQuestion.id) : false;
  const isAnswerLocked = attempt.mode === 'LATIHAN' && Boolean(currentSelected);

  return (
    <div className="min-h-screen bg-paper-100">
      {/* CAT Top Telemetry Bar */}
      <header className="sticky top-0 z-40 border-b border-paper-300 bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="rounded bg-ink-950 px-2 py-0.5 font-mono text-xs font-semibold text-white">
              {attempt.mode === 'TRYOUT_SKD' ? 'CAT' : 'LATIHAN'}
            </span>
            <h1 className="truncate text-sm font-semibold text-ink-950 max-w-[200px] sm:max-w-md">
              {attempt.title}
            </h1>
            {saving ? (
              <span className="hidden font-mono text-[11px] text-ink-400 sm:inline">
                Menyimpan...
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono text-sm font-bold tabular-nums',
                isCriticalTime
                  ? 'border-garuda-200 bg-garuda-50 text-garuda-700'
                  : isWarningTime
                    ? 'border-ochre-200 bg-ochre-50 text-ochre-800'
                    : 'border-paper-300 bg-paper-50 text-ink-950'
              )}
            >
              <Clock className="h-4 w-4" />
              <span>{formatDuration(remainingSeconds)}</span>
            </div>

            <button
              onClick={() => setConfirmModal(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-garuda-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-garuda-700"
            >
              <Send className="h-3.5 w-3.5" />
              Selesai
            </button>
          </div>
        </div>
      </header>

      {/* Split Workspace */}
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Left Question Canvas */}
        <main className="lg:col-span-8">
          {currentQuestion ? (
            <div className="rounded-lg border border-paper-300 bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-paper-200 pb-4">
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="rounded bg-ink-950 px-2.5 py-1 font-semibold text-white">
                    Soal {currentIndex + 1} / {questions.length}
                  </span>
                  <span className="rounded border border-paper-300 bg-paper-50 px-2 py-1 font-semibold text-ink-800">
                    {currentQuestion.category}
                  </span>
                  <span className="text-ink-500">{currentQuestion.subtopic}</span>
                </div>

                {isAnswerLocked ? (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-paper-300 bg-paper-100 px-3 py-1 font-mono text-[11px] font-semibold text-ink-700">
                    <Lock className="h-3.5 w-3.5 text-ink-600" />
                    Jawaban Terkunci
                  </span>
                ) : (
                  <button
                    onClick={handleToggleFlag}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-medium transition-colors',
                      isCurrentFlagged
                        ? 'border-ochre-200 bg-ochre-50 text-ochre-800'
                        : 'border-paper-300 bg-white text-ink-600 hover:bg-paper-50'
                    )}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    {isCurrentFlagged ? 'Ditandai Ragu-Ragu' : 'Tandai Ragu-Ragu (R)'}
                  </button>
                )}
              </div>

              <div className="mt-6 text-[16px] leading-[1.75] text-ink-950 whitespace-pre-line">
                {currentQuestion.questionText}
              </div>

              {currentQuestion.questionImages && currentQuestion.questionImages.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-3">
                  {currentQuestion.questionImages.map((img, imgIdx) => (
                    <button
                      key={imgIdx}
                      type="button"
                      onClick={() => setZoomedImage(img)}
                      className="group relative overflow-hidden rounded-md border border-paper-300 bg-white p-2.5 transition hover:border-ink-600"
                      title="Klik untuk memperbesar gambar"
                    >
                      <img
                        src={img.url}
                        alt={img.alt || `Gambar soal ${currentIndex + 1}`}
                        className="max-h-72 w-auto max-w-full object-contain"
                      />
                      <span className="absolute right-2 top-2 rounded bg-ink-950/75 p-1 text-white opacity-0 transition group-hover:opacity-100">
                        <ZoomIn className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  ))}
                </div>
              ) : null}

              <div
                className={cn(
                  'mt-6',
                  currentQuestion.options.every((o) => isRedundantOptionLabel(o))
                    ? 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3'
                    : 'space-y-2.5'
                )}
              >
                {currentQuestion.options.map((opt) => {
                  const selected = currentSelected === opt.key;
                  const optImages = opt.images || [];
                  const hideText = isRedundantOptionLabel(opt);

                  return (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={isAnswerLocked}
                      onClick={() => handleSelectOption(opt.key)}
                      className={cn(
                        'flex w-full items-start gap-3.5 rounded-md border p-4 text-left transition-colors',
                        selected
                          ? 'border-ink-950 bg-paper-100 ring-1 ring-ink-950'
                          : isAnswerLocked
                            ? 'cursor-not-allowed border-paper-200 bg-paper-50/50 opacity-60'
                            : 'border-paper-300 bg-white hover:border-ink-400 hover:bg-paper-50'
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded font-mono text-xs font-bold',
                          selected
                            ? 'bg-ink-950 text-white'
                            : 'border border-paper-300 bg-paper-50 text-ink-700'
                        )}
                      >
                        {opt.key}
                      </span>
                      <div className="flex-1 space-y-2">
                        {!hideText ? (
                          <span className="block text-sm leading-relaxed text-ink-900">
                            {opt.text}
                          </span>
                        ) : null}
                        {optImages.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {optImages.map((img, imgIdx) => (
                              <div
                                key={imgIdx}
                                className="rounded border border-paper-200 bg-white p-1.5"
                              >
                                <img
                                  src={img.url}
                                  alt={img.alt || `Pilihan ${opt.key}`}
                                  className="max-h-36 w-auto max-w-full object-contain"
                                />
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Instant Explanation for Practice Mode if enabled */}
              {packageInfo?.showInstantExplanation && currentSelected && currentQuestion.explanation ? (
                <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-950">
                  <p className="font-semibold">
                    Pembahasan Langsung{' '}
                    {currentQuestion.correctOption
                      ? `(Opsi terbaik: ${currentQuestion.correctOption})`
                      : ''}
                  </p>
                  <p className="mt-1">{currentQuestion.explanation}</p>
                </div>
              ) : null}

              {/* Navigation Footer */}
              <div className="mt-8 flex items-center justify-between border-t border-paper-200 pt-5">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-md border border-paper-300 bg-white px-4 py-2 text-xs font-semibold text-ink-800 hover:bg-paper-50 disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Sebelumnya
                </button>

                <button
                  type="button"
                  disabled={currentIndex === questions.length - 1}
                  onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 rounded-md bg-ink-950 px-4 py-2 text-xs font-semibold text-white hover:bg-ink-700 disabled:opacity-40"
                >
                  {isAnswerLocked ? 'Soal Berikutnya' : 'Simpan & Lanjutkan'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : null}
        </main>

        {/* Right Sticky CAT Matrix Panel */}
        <aside className="lg:col-span-4">
          <div className="sticky top-20 rounded-lg border border-paper-300 bg-white p-5">
            <div className="flex items-center justify-between border-b border-paper-200 pb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-800">
                Navigasi Soal
              </h2>
              <span className="font-mono text-xs text-ink-600 tabular-nums">
                {answeredCount}/{questions.length} terjawab
              </span>
            </div>

            {/* Category filter tabs */}
            <div className="mt-3 flex gap-1">
              {(['ALL', 'TWK', 'TIU', 'TKP'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setMatrixCategory(cat)}
                  className={cn(
                    'flex-1 rounded py-1 font-mono text-[11px] font-semibold transition-colors',
                    matrixCategory === cat
                      ? 'bg-ink-950 text-white'
                      : 'bg-paper-100 text-ink-600 hover:bg-paper-200'
                  )}
                >
                  {cat === 'ALL' ? 'Semua' : cat}
                </button>
              ))}
            </div>

            {/* Number Matrix */}
            <div className="mt-4 grid max-h-[340px] grid-cols-6 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-8 lg:grid-cols-6">
              {matrixIndices.map(({ q, idx }) => {
                const isCurrent = idx === currentIndex;
                const isAns = Boolean(answers[String(q.id)]);
                const isFlg = flagged.includes(q.id);

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={cn(
                      'flex h-9 items-center justify-center rounded font-mono text-xs font-semibold tabular-nums transition-colors',
                      isCurrent ? 'ring-2 ring-ink-950 ring-offset-1' : '',
                      isFlg
                        ? 'border border-ochre-200 bg-ochre-100 text-ochre-800'
                        : isAns
                          ? 'bg-emerald-700 text-white'
                          : 'border border-paper-300 bg-paper-50 text-ink-700 hover:bg-paper-200'
                    )}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-paper-200 pt-3 text-[11px] text-ink-600">
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-emerald-700" />
                <span>{attempt.mode === 'LATIHAN' ? 'Terkunci' : 'Terjawab'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-ochre-200 bg-ochre-100" />
                <span>Ragu-ragu</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-paper-300 bg-paper-50" />
                <span>Kosong</span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-1.5 rounded bg-paper-50 px-3 py-2 text-[11px] text-ink-500">
              <HelpCircle className="h-3.5 w-3.5 shrink-0" />
              <span>
                {attempt.mode === 'LATIHAN'
                  ? 'Mode Latihan: jawaban otomatis terkunci setelah dipilih.'
                  : 'Pintasan: A–E pilih, ←/→ pindah, R ragu-ragu'}
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Confirm Submit Modal */}
      {confirmModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-paper-300 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-garuda-600" />
              <div>
                <h3 className="font-serif text-xl font-medium text-ink-950">
                  Akhiri Sesi Ujian?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-600">
                  Setelah dikumpulkan, jawaban tidak dapat diubah lagi dan skor akhir akan langsung dihitung.
                </p>
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-3 gap-2 rounded-md border border-paper-200 bg-paper-50 p-3 text-center font-mono">
              <div>
                <dt className="text-[10px] uppercase text-ink-500">Terjawab</dt>
                <dd className="text-lg font-bold text-emerald-700">{answeredCount}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase text-ink-500">Ragu-ragu</dt>
                <dd className="text-lg font-bold text-ochre-700">{flagged.length}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase text-ink-500">Kosong</dt>
                <dd className="text-lg font-bold text-garuda-700">{unansweredCount}</dd>
              </div>
            </dl>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmModal(false)}
                className="rounded-md border border-paper-300 bg-white px-4 py-2 text-xs font-semibold text-ink-700 hover:bg-paper-50"
              >
                Periksa Lagi
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitExam}
                className="inline-flex items-center gap-1.5 rounded-md bg-garuda-600 px-4 py-2 text-xs font-semibold text-white hover:bg-garuda-700 disabled:opacity-60"
              >
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Ya, Kumpulkan Jawaban
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {zoomedImage ? (
        <div
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/80 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-4xl overflow-auto rounded-lg bg-white p-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setZoomedImage(null)}
              className="absolute right-3 top-3 rounded-md bg-ink-950 p-1.5 text-white hover:bg-ink-700"
              aria-label="Tutup gambar"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={zoomedImage.url}
              alt={zoomedImage.alt || 'Pratinjau gambar'}
              className="max-h-[82vh] w-auto object-contain"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
