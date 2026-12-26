import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { examAttempts, materialProgress, materials, practicePackages, questions } from '@/db/schema';
import { and, asc, count, desc, eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import { StartExamButton } from '@/components/StartExamButton';
import { SKD_CONFIG } from '@/lib/skd';
import { formatDateId } from '@/lib/utils';
import { ArrowUpRight, BookOpen, CheckCircle2, Clock, FileText, PlayCircle, SlidersHorizontal } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const [
    attempts,
    tryoutPackages,
    packages,
    [{ value: totalMaterials }],
    [{ value: completedMaterials }],
    [{ value: twkCount }],
    [{ value: tiuCount }],
    [{ value: tkpCount }],
  ] = await Promise.all([
    db
      .select()
      .from(examAttempts)
      .where(eq(examAttempts.userId, user.userId))
      .orderBy(desc(examAttempts.startedAt))
      .limit(12),
    db
      .select()
      .from(practicePackages)
      .where(and(eq(practicePackages.isActive, true), eq(practicePackages.type, 'TRYOUT_SKD')))
      .orderBy(asc(practicePackages.id)),
    db
      .select()
      .from(practicePackages)
      .where(and(eq(practicePackages.isActive, true), eq(practicePackages.type, 'LATIHAN')))
      .orderBy(desc(practicePackages.createdAt))
      .limit(4),
    db.select({ value: count() }).from(materials).where(eq(materials.isPublished, true)),
    db.select({ value: count() }).from(materialProgress).where(eq(materialProgress.userId, user.userId)),
    db.select({ value: count() }).from(questions).where(eq(questions.category, 'TWK')),
    db.select({ value: count() }).from(questions).where(eq(questions.category, 'TIU')),
    db.select({ value: count() }).from(questions).where(eq(questions.category, 'TKP')),
  ]);

  const firstTryoutPkg = tryoutPackages[0] || null;
  const activeAttempt = attempts.find((a) => a.status === 'IN_PROGRESS');
  const completedTryouts = attempts.filter((a) => a.status === 'COMPLETED' && a.mode === 'TRYOUT_SKD');
  const bestTryout = completedTryouts.reduce<typeof completedTryouts[0] | null>(
    (best, cur) => (!best || cur.totalScore > best.totalScore ? cur : best),
    null
  );

  const subtestMetrics = [
    {
      code: 'TWK',
      label: 'Wawasan Kebangsaan',
      score: bestTryout?.scoreTwk ?? 0,
      passing: SKD_CONFIG.PASSING_GRADE.TWK,
      max: SKD_CONFIG.MAX_SCORE.TWK,
    },
    {
      code: 'TIU',
      label: 'Intelegensi Umum',
      score: bestTryout?.scoreTiu ?? 0,
      passing: SKD_CONFIG.PASSING_GRADE.TIU,
      max: SKD_CONFIG.MAX_SCORE.TIU,
    },
    {
      code: 'TKP',
      label: 'Karakteristik Pribadi',
      score: bestTryout?.scoreTkp ?? 0,
      passing: SKD_CONFIG.PASSING_GRADE.TKP,
      max: SKD_CONFIG.MAX_SCORE.TKP,
    },
  ];

  const materialPct = totalMaterials > 0 ? Math.round((completedMaterials / totalMaterials) * 100) : 0;

  return (
    <div className="min-h-screen bg-paper-100">
      <Navbar user={user} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        {/* Editorial Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-paper-300 pb-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-ink-500">
              Ruang Persiapan SKD CPNS
            </p>
            <h1 className="mt-1 font-serif text-3xl font-medium tracking-tight text-ink-950 sm:text-4xl">
              Selamat belajar, {user.name}.
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-500">
            <span className="rounded border border-paper-300 bg-white px-2.5 py-1">
              Bank Soal: <strong className="text-ink-900">{twkCount + tiuCount + tkpCount}</strong>
            </span>
            <span className="rounded border border-paper-300 bg-white px-2.5 py-1">
              TWK {twkCount} · TIU {tiuCount} · TKP {tkpCount}
            </span>
          </div>
        </div>

        {/* Resume Banner if an attempt is IN_PROGRESS */}
        {activeAttempt ? (
          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-lg border border-ochre-200 bg-ochre-50 px-5 py-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <PlayCircle className="mt-0.5 h-5 w-5 shrink-0 text-ochre-700" />
              <div>
                <p className="text-sm font-semibold text-ochre-800">
                  Sesi ujian sedang berlangsung: {activeAttempt.title}
                </p>
                <p className="mt-0.5 text-xs text-ochre-700">
                  Dimulai {formatDateId(activeAttempt.startedAt)} · {Object.keys(activeAttempt.answers || {}).length} dari{' '}
                  {activeAttempt.questionIds.length} soal telah dijawab.
                </p>
              </div>
            </div>
            <Link
              href={`/ujian/${activeAttempt.id}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-ink-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-ink-700"
            >
              Lanjutkan Ujian
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : null}

        {/* Top Asymmetric Grid: Tryout SKD 110 Spec + Passing Grade Readiness */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Tryout SKD 110 Primary Launch Card */}
          <section className="flex flex-col justify-between rounded-lg border border-paper-300 bg-white p-6 lg:col-span-7">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded border border-garuda-200 bg-garuda-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-garuda-700">
                  Simulasi Resmi CAT BKN
                </span>
                <span className="font-mono text-xs text-ink-500">
                  {tryoutPackages.length} Paket Tersedia
                </span>
              </div>

              <h2 className="mt-4 font-serif text-2xl font-medium text-ink-950">
                Tryout SKD 110 Soal
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">
                Simulasi penuh sesuai komposisi resmi BKN dengan pengatur waktu mundur 100 menit, navigasi matriks 1–110, penanda ragu-ragu, serta evaluasi Nilai Ambang Batas otomatis.
              </p>

              <dl className="mt-5 grid grid-cols-3 divide-x divide-paper-200 rounded-md border border-paper-200 bg-paper-50 py-3">
                <div className="px-4">
                  <dt className="font-mono text-[11px] uppercase text-ink-500">TWK</dt>
                  <dd className="mt-0.5 font-mono text-lg font-semibold text-ink-950">30 Soal</dd>
                  <dd className="text-[11px] text-ink-500">NAB ≥ 65</dd>
                </div>
                <div className="px-4">
                  <dt className="font-mono text-[11px] uppercase text-ink-500">TIU</dt>
                  <dd className="mt-0.5 font-mono text-lg font-semibold text-ink-950">35 Soal</dd>
                  <dd className="text-[11px] text-ink-500">NAB ≥ 80</dd>
                </div>
                <div className="px-4">
                  <dt className="font-mono text-[11px] uppercase text-ink-500">TKP</dt>
                  <dd className="mt-0.5 font-mono text-lg font-semibold text-ink-950">45 Soal</dd>
                  <dd className="text-[11px] text-ink-500">NAB ≥ 166</dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-paper-200 pt-5">
              <div className="flex items-center gap-2 text-xs text-ink-500">
                <Clock className="h-4 w-4 text-ink-400" />
                <span>Durasi 100 menit · Skor maks 550</span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/tryout"
                  className="inline-flex items-center gap-1.5 rounded-md border border-ink-900 bg-white px-4 py-2.5 text-sm font-semibold text-ink-950 transition-colors hover:bg-ink-900 hover:text-white"
                >
                  Pilih Paket ({tryoutPackages.length})
                </Link>
                {firstTryoutPkg ? (
                  <StartExamButton
                    mode="TRYOUT_SKD"
                    packageId={firstTryoutPkg.id}
                    label="Mulai Paket 1"
                  />
                ) : null}
              </div>
            </div>
          </section>

          {/* Passing Grade Readiness Telemetry */}
          <section className="flex flex-col justify-between rounded-lg border border-paper-300 bg-white p-6 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-700">
                  Kesiapan Ambang Batas
                </h2>
                <span className="font-mono text-xs text-ink-500">
                  {bestTryout ? `Skor Terbaik: ${bestTryout.totalScore}/550` : 'Belum ada Tryout'}
                </span>
              </div>

              <div className="mt-5 space-y-4">
                {subtestMetrics.map((m) => {
                  const pct = Math.min(100, Math.round((m.score / m.max) * 100));
                  const nabPct = Math.round((m.passing / m.max) * 100);
                  const passed = m.score >= m.passing;

                  return (
                    <div key={m.code}>
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="font-semibold text-ink-900">
                          {m.code} <span className="font-normal text-ink-500">· {m.label}</span>
                        </span>
                        <span className="font-mono font-semibold text-ink-950 tabular-nums">
                          {m.score}
                          <span className="font-normal text-ink-400">/{m.max}</span>
                          <span
                            className={`ml-2 rounded px-1.5 py-0.5 text-[10px] ${
                              bestTryout
                                ? passed
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-garuda-50 text-garuda-700'
                                : 'bg-paper-200 text-ink-500'
                            }`}
                          >
                            NAB {m.passing}
                          </span>
                        </span>
                      </div>
                      <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-paper-200">
                        <div
                          className={`h-full rounded-full transition-all ${
                            passed ? 'bg-emerald-700' : 'bg-garuda-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                        <div
                          title={`Batas Lulus ${m.passing}`}
                          className="absolute top-0 h-full w-0.5 bg-ink-950"
                          style={{ left: `${nabPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between rounded-md border border-paper-200 bg-paper-50 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-4 w-4 text-ink-700" />
                <div>
                  <p className="text-xs font-semibold text-ink-900">Progres Materi Belajar</p>
                  <p className="text-[11px] text-ink-500">
                    {completedMaterials} dari {totalMaterials} modul selesai ({materialPct}%)
                  </p>
                </div>
              </div>
              <Link
                href="/materi"
                className="text-xs font-semibold text-garuda-600 hover:text-garuda-700"
              >
                Buka Materi →
              </Link>
            </div>
          </section>
        </div>

        {/* Second Row: Custom Practice Packages + Recent Attempts */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Custom Practice Packages */}
          <section className="rounded-lg border border-paper-300 bg-white p-6 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-paper-200 pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-ink-700" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-700">
                  Latihan Soal Kustom
                </h2>
              </div>
              <Link href="/latihan" className="text-xs font-semibold text-garuda-600 hover:underline">
                Lihat Semua
              </Link>
            </div>

            <div className="mt-4 divide-y divide-paper-200">
              {packages.map((pkg) => (
                <div key={pkg.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-500">
                        {pkg.category} · {pkg.questionCount} Soal · {pkg.durationMinutes} Menit
                      </span>
                      <h3 className="mt-0.5 text-sm font-semibold text-ink-950">{pkg.title}</h3>
                    </div>
                    <StartExamButton
                      mode="LATIHAN"
                      packageId={pkg.id}
                      label="Mulai"
                      variant="secondary"
                      className="px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
              ))}
              {packages.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-500">
                  Belum ada paket latihan aktif. Tambahkan melalui Panel Admin.
                </p>
              ) : null}
            </div>
          </section>

          {/* Recent Attempts Table */}
          <section className="rounded-lg border border-paper-300 bg-white p-6 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-paper-200 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-ink-700" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-700">
                  Riwayat Ujian Terbaru
                </h2>
              </div>
              <span className="font-mono text-xs text-ink-500">{attempts.length} sesi terakhir</span>
            </div>

            {attempts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <CheckCircle2 className="h-8 w-8 text-paper-300" />
                <p className="mt-3 text-sm font-medium text-ink-700">Belum ada riwayat pengerjaan</p>
                <p className="mt-1 max-w-xs text-xs text-ink-500">
                  Mulai Tryout SKD 110 atau pilih salah satu paket Latihan Soal untuk mengukur skor awal Anda.
                </p>
              </div>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-paper-200 font-mono text-[11px] uppercase text-ink-500">
                      <th className="py-2 pr-3 font-medium">Sesi</th>
                      <th className="py-2 px-2 text-right font-medium">TWK</th>
                      <th className="py-2 px-2 text-right font-medium">TIU</th>
                      <th className="py-2 px-2 text-right font-medium">TKP</th>
                      <th className="py-2 px-2 text-right font-medium">Total</th>
                      <th className="py-2 pl-2 text-right font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-paper-200">
                    {attempts.map((a) => (
                      <tr key={a.id} className="hover:bg-paper-50">
                        <td className="py-2.5 pr-3">
                          <Link
                            href={`/ujian/${a.id}`}
                            className="font-medium text-ink-950 hover:text-garuda-600 hover:underline"
                          >
                            {a.title}
                          </Link>
                          <p className="text-[11px] text-ink-400">{formatDateId(a.startedAt)}</p>
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-ink-700">
                          {a.status === 'COMPLETED' ? a.scoreTwk : '—'}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-ink-700">
                          {a.status === 'COMPLETED' ? a.scoreTiu : '—'}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-ink-700">
                          {a.status === 'COMPLETED' ? a.scoreTkp : '—'}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono font-semibold tabular-nums text-ink-950">
                          {a.status === 'COMPLETED' ? a.totalScore : '—'}
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          {a.status === 'IN_PROGRESS' ? (
                            <Link
                              href={`/ujian/${a.id}`}
                              className="inline-block rounded bg-ochre-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-ochre-800"
                            >
                              LANJUTKAN
                            </Link>
                          ) : a.isPassed ? (
                            <Link
                              href={`/ujian/${a.id}`}
                              className="inline-block rounded bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700"
                            >
                              LULUS
                            </Link>
                          ) : (
                            <Link
                              href={`/ujian/${a.id}`}
                              className="inline-block rounded bg-garuda-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-garuda-700"
                            >
                              BELUM LULUS
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
