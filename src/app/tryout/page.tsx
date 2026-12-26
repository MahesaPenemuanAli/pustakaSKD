import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { examAttempts, practicePackages, questions } from '@/db/schema';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import { StartExamButton } from '@/components/StartExamButton';
import { SKD_CONFIG } from '@/lib/skd';
import { formatDateId } from '@/lib/utils';
import { AlertCircle, CheckCircle2, Clock, Layers, Shield, ShieldCheck } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function TryoutPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const [tryoutPackages, groupedCounts, history] = await Promise.all([
    db
      .select()
      .from(practicePackages)
      .where(and(eq(practicePackages.isActive, true), eq(practicePackages.type, 'TRYOUT_SKD')))
      .orderBy(asc(practicePackages.id)),
    db
      .select({
        packageId: questions.packageId,
        category: questions.category,
        cnt: sql<number>`count(*)::int`,
      })
      .from(questions)
      .groupBy(questions.packageId, questions.category),
    db
      .select()
      .from(examAttempts)
      .where(and(eq(examAttempts.userId, user.userId), eq(examAttempts.mode, 'TRYOUT_SKD')))
      .orderBy(desc(examAttempts.startedAt))
      .limit(15),
  ]);

  const statsMap = new Map<number, { TWK: number; TIU: number; TKP: number }>();
  for (const row of groupedCounts) {
    if (!row.packageId) continue;
    const cur = statsMap.get(row.packageId) || { TWK: 0, TIU: 0, TKP: 0 };
    cur[row.category] = Number(row.cnt) || 0;
    statsMap.set(row.packageId, cur);
  }

  const enrichedPackages = tryoutPackages.map((pkg) => {
    const s = statsMap.get(pkg.id) || { TWK: 0, TIU: 0, TKP: 0 };
    const total = s.TWK + s.TIU + s.TKP;
    const ready =
      s.TWK >= SKD_CONFIG.QUOTA.TWK &&
      s.TIU >= SKD_CONFIG.QUOTA.TIU &&
      s.TKP >= SKD_CONFIG.QUOTA.TKP;
    return { ...pkg, stats: { ...s, total, ready } };
  });

  return (
    <div className="min-h-screen bg-paper-100">
      <Navbar user={user} />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="flex flex-col justify-between gap-4 border-b border-paper-300 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-garuda-600">
              Computer Assisted Test · Simulasi Penuh
            </p>
            <h1 className="mt-1 font-serif text-3xl font-medium text-ink-950 sm:text-4xl">
              Tryout SKD 110 Soal
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-ink-600">
              Pilih paket simulasi resmi Seleksi Kompetensi Dasar CPNS. Setiap paket memiliki bank soal tersendiri (30 TWK, 35 TIU, 45 TKP) dengan durasi 100 menit tanpa jeda.
            </p>
          </div>
          {user.role === 'ADMIN' ? (
            <Link
              href="/admin?tab=tryout"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-ink-900 bg-white px-3.5 py-2 text-xs font-semibold text-ink-950 transition-colors hover:bg-ink-900 hover:text-white"
            >
              <Shield className="h-3.5 w-3.5" />
              Kelola Paket Tryout
            </Link>
          ) : null}
        </div>

        {/* Daftar Paket Tryout SKD */}
        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-800">
              Daftar Paket Tryout ({enrichedPackages.length} Paket Aktif)
            </h2>
            <span className="font-mono text-xs text-ink-500">110 Soal · 100 Menit · Skor Maks 550</span>
          </div>

          {enrichedPackages.length === 0 ? (
            <div className="mt-4 rounded-lg border border-paper-300 bg-white p-10 text-center">
              <p className="text-sm font-medium text-ink-700">Belum ada paket Tryout SKD aktif.</p>
              <p className="mt-1 text-xs text-ink-500">
                Admin dapat membuat Paket Tryout SKD baru dan mengimpor 110 soal melalui Panel Admin → Tryout SKD 110.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              {enrichedPackages.map((pkg, idx) => (
                <article
                  key={pkg.id}
                  className="flex flex-col justify-between rounded-lg border border-paper-300 bg-white p-6 transition-colors hover:border-ink-400"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded border border-paper-300 bg-paper-50 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-800">
                        Paket #{idx + 1} · CAT BKN
                      </span>
                      {pkg.stats.ready ? (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          SIAP 110 SOAL
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-garuda-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-garuda-700">
                          <AlertCircle className="h-3 w-3" />
                          BELUM LENGKAP ({pkg.stats.total}/110)
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 font-serif text-xl font-medium text-ink-950">{pkg.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-600">
                      {pkg.description ||
                        'Simulasi penuh 110 soal SKD CPNS sesuai standar Nilai Ambang Batas BKN.'}
                    </p>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-md border border-paper-200 bg-paper-50 p-3 font-mono text-[11px]">
                      <div>
                        <span className="text-ink-500">TWK</span>
                        <p
                          className={
                            pkg.stats.TWK >= SKD_CONFIG.QUOTA.TWK
                              ? 'font-semibold text-emerald-700'
                              : 'font-semibold text-garuda-700'
                          }
                        >
                          {pkg.stats.TWK}/{SKD_CONFIG.QUOTA.TWK}
                        </p>
                      </div>
                      <div>
                        <span className="text-ink-500">TIU</span>
                        <p
                          className={
                            pkg.stats.TIU >= SKD_CONFIG.QUOTA.TIU
                              ? 'font-semibold text-emerald-700'
                              : 'font-semibold text-garuda-700'
                          }
                        >
                          {pkg.stats.TIU}/{SKD_CONFIG.QUOTA.TIU}
                        </p>
                      </div>
                      <div>
                        <span className="text-ink-500">TKP</span>
                        <p
                          className={
                            pkg.stats.TKP >= SKD_CONFIG.QUOTA.TKP
                              ? 'font-semibold text-emerald-700'
                              : 'font-semibold text-garuda-700'
                          }
                        >
                          {pkg.stats.TKP}/{SKD_CONFIG.QUOTA.TKP}
                        </p>
                      </div>
                    </div>

                    <dl className="mt-3 flex flex-wrap gap-4 font-mono text-xs text-ink-600">
                      <div className="flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5 text-ink-400" />
                        <span>110 Soal</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-ink-400" />
                        <span>100 Menit</span>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-5 border-t border-paper-200 pt-4">
                    {pkg.stats.ready ? (
                      <StartExamButton
                        mode="TRYOUT_SKD"
                        packageId={pkg.id}
                        label="Mulai Tryout Paket Ini"
                        className="w-full"
                      />
                    ) : (
                      <p className="rounded-md border border-garuda-200 bg-garuda-50 px-3 py-2 text-xs text-garuda-700">
                        Soal paket ini belum mencapai kuota 30 TWK / 35 TIU / 45 TKP. Lengkapi melalui Panel Admin.
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Official Specification Table */}
        <section className="mt-8 rounded-lg border border-paper-300 bg-white p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-800">
              Komposisi &amp; Nilai Ambang Batas (Formasi Umum)
            </h2>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-600">
              <Clock className="h-3.5 w-3.5" />
              Total Durasi: 100 Menit (6.000 detik)
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-paper-300 font-mono text-xs uppercase text-ink-500">
                  <th className="py-2.5 pr-4">Subtes</th>
                  <th className="py-2.5 px-3 text-right">Jumlah Soal</th>
                  <th className="py-2.5 px-3">Bobot Penilaian</th>
                  <th className="py-2.5 px-3 text-right">Ambang Batas</th>
                  <th className="py-2.5 pl-3 text-right">Skor Maks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-200 text-xs sm:text-sm">
                <tr>
                  <td className="py-3 pr-4 font-semibold text-ink-950">TWK — Wawasan Kebangsaan</td>
                  <td className="py-3 px-3 text-right font-mono">30</td>
                  <td className="py-3 px-3 text-ink-600">Benar +5, Salah/Kosong 0</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-garuda-700">65</td>
                  <td className="py-3 pl-3 text-right font-mono">150</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-ink-950">TIU — Intelegensi Umum</td>
                  <td className="py-3 px-3 text-right font-mono">35</td>
                  <td className="py-3 px-3 text-ink-600">Benar +5, Salah/Kosong 0</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-garuda-700">80</td>
                  <td className="py-3 pl-3 text-right font-mono">175</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-ink-950">TKP — Karakteristik Pribadi</td>
                  <td className="py-3 px-3 text-right font-mono">45</td>
                  <td className="py-3 px-3 text-ink-600">Skala 1–5 per opsi, Kosong 0</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-garuda-700">166</td>
                  <td className="py-3 pl-3 text-right font-mono">225</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Keyboard & CAT Rules Note */}
        <div className="mt-6 flex items-start gap-3 rounded-lg border border-paper-300 bg-paper-50 px-5 py-4 text-xs text-ink-700">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ink-700" />
          <p className="leading-relaxed">
            <strong>Pintasan Keyboard CAT:</strong> Gunakan tombol{' '}
            <code className="rounded bg-paper-200 px-1.5 py-0.5 font-mono">A</code>–
            <code className="rounded bg-paper-200 px-1.5 py-0.5 font-mono">E</code> untuk memilih jawaban,{' '}
            <code className="rounded bg-paper-200 px-1.5 py-0.5 font-mono">←</code> /{' '}
            <code className="rounded bg-paper-200 px-1.5 py-0.5 font-mono">→</code> untuk berpindah soal, dan{' '}
            <code className="rounded bg-paper-200 px-1.5 py-0.5 font-mono">R</code> untuk menandai ragu-ragu. Jawaban masih dapat diubah selama waktu Tryout belum berakhir.
          </p>
        </div>

        {/* Past Tryout SKD History */}
        <section className="mt-8 rounded-lg border border-paper-300 bg-white p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-800">
            Riwayat Tryout SKD 110 Anda
          </h2>
          {history.length === 0 ? (
            <p className="mt-4 text-xs text-ink-500">Anda belum pernah mengikuti Tryout SKD 110.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-paper-200 font-mono text-[11px] uppercase text-ink-500">
                    <th className="py-2 pr-3">Paket &amp; Tanggal</th>
                    <th className="py-2 px-2 text-right">TWK (≥65)</th>
                    <th className="py-2 px-2 text-right">TIU (≥80)</th>
                    <th className="py-2 px-2 text-right">TKP (≥166)</th>
                    <th className="py-2 px-2 text-right">Total</th>
                    <th className="py-2 pl-2 text-right">Hasil</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-paper-200">
                  {history.map((h) => (
                    <tr key={h.id} className="hover:bg-paper-50">
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-ink-950">{h.title}</p>
                        <p className="text-[11px] text-ink-400">{formatDateId(h.startedAt)}</p>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono">{h.scoreTwk}</td>
                      <td className="py-2.5 px-2 text-right font-mono">{h.scoreTiu}</td>
                      <td className="py-2.5 px-2 text-right font-mono">{h.scoreTkp}</td>
                      <td className="py-2.5 px-2 text-right font-mono font-semibold text-ink-950">
                        {h.totalScore}
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <Link
                          href={`/ujian/${h.id}`}
                          className="font-semibold text-garuda-600 hover:underline"
                        >
                          {h.status === 'IN_PROGRESS'
                            ? 'Lanjutkan →'
                            : h.isPassed
                              ? 'Lulus · Lihat Pembahasan'
                              : 'Belum Lulus · Evaluasi'}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
