import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { examAttempts, questions } from '@/db/schema';
import { and, count, desc, eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import { StartExamButton } from '@/components/StartExamButton';
import { SKD_CONFIG } from '@/lib/skd';
import { formatDateId } from '@/lib/utils';
import { AlertCircle, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function TryoutPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const [[{ value: twkCount }], [{ value: tiuCount }], [{ value: tkpCount }], history] =
    await Promise.all([
      db.select({ value: count() }).from(questions).where(eq(questions.category, 'TWK')),
      db.select({ value: count() }).from(questions).where(eq(questions.category, 'TIU')),
      db.select({ value: count() }).from(questions).where(eq(questions.category, 'TKP')),
      db
        .select()
        .from(examAttempts)
        .where(and(eq(examAttempts.userId, user.userId), eq(examAttempts.mode, 'TRYOUT_SKD')))
        .orderBy(desc(examAttempts.startedAt))
        .limit(15),
    ]);

  const ready =
    twkCount >= SKD_CONFIG.QUOTA.TWK &&
    tiuCount >= SKD_CONFIG.QUOTA.TIU &&
    tkpCount >= SKD_CONFIG.QUOTA.TKP;

  return (
    <div className="min-h-screen bg-paper-100">
      <Navbar user={user} />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="border-b border-paper-300 pb-6">
          <p className="font-mono text-xs uppercase tracking-widest text-garuda-600">
            Computer Assisted Test · Simulasi Penuh
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-ink-950 sm:text-4xl">
            Tryout SKD 110 Soal
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-600">
            Mengikuti format resmi Seleksi Kompetensi Dasar CPNS: 110 butir soal acak dari bank soal dalam waktu 100 menit tanpa jeda.
          </p>
        </div>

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
                  <th className="py-2.5 px-3 text-right">Skor Maks</th>
                  <th className="py-2.5 pl-3 text-right">Bank Soal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-200 text-xs sm:text-sm">
                <tr>
                  <td className="py-3 pr-4 font-semibold text-ink-950">TWK — Wawasan Kebangsaan</td>
                  <td className="py-3 px-3 text-right font-mono">30</td>
                  <td className="py-3 px-3 text-ink-600">Benar +5, Salah/Kosong 0</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-garuda-700">65</td>
                  <td className="py-3 px-3 text-right font-mono">150</td>
                  <td className="py-3 pl-3 text-right font-mono">
                    <span className={twkCount >= 30 ? 'text-emerald-700' : 'text-garuda-600'}>
                      {twkCount} tersedia
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-ink-950">TIU — Intelegensi Umum</td>
                  <td className="py-3 px-3 text-right font-mono">35</td>
                  <td className="py-3 px-3 text-ink-600">Benar +5, Salah/Kosong 0</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-garuda-700">80</td>
                  <td className="py-3 px-3 text-right font-mono">175</td>
                  <td className="py-3 pl-3 text-right font-mono">
                    <span className={tiuCount >= 35 ? 'text-emerald-700' : 'text-garuda-600'}>
                      {tiuCount} tersedia
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-ink-950">TKP — Karakteristik Pribadi</td>
                  <td className="py-3 px-3 text-right font-mono">45</td>
                  <td className="py-3 px-3 text-ink-600">Skala 1–5 per opsi, Kosong 0</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-garuda-700">166</td>
                  <td className="py-3 px-3 text-right font-mono">225</td>
                  <td className="py-3 pl-3 text-right font-mono">
                    <span className={tkpCount >= 45 ? 'text-emerald-700' : 'text-garuda-600'}>
                      {tkpCount} tersedia
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex flex-col justify-between gap-4 border-t border-paper-200 pt-5 sm:flex-row sm:items-center">
            {ready ? (
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                <span>Bank soal siap untuk mengacak 110 soal SKD penuh.</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs font-medium text-garuda-700">
                <AlertCircle className="h-4 w-4" />
                <span>Bank soal belum mencukupi kuota 30/35/45. Tambah soal di Panel Admin.</span>
              </div>
            )}

            <StartExamButton mode="TRYOUT_SKD" label="Mulai Tryout SKD 110 Sekarang" />
          </div>
        </section>

        {/* Keyboard & CAT Rules Note */}
        <div className="mt-6 flex items-start gap-3 rounded-lg border border-paper-300 bg-paper-50 px-5 py-4 text-xs text-ink-700">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ink-700" />
          <p className="leading-relaxed">
            <strong>Pintasan Keyboard CAT:</strong> Gunakan tombol <code className="rounded bg-paper-200 px-1.5 py-0.5 font-mono">A</code>–<code className="rounded bg-paper-200 px-1.5 py-0.5 font-mono">E</code> untuk memilih jawaban, <code className="rounded bg-paper-200 px-1.5 py-0.5 font-mono">←</code> / <code className="rounded bg-paper-200 px-1.5 py-0.5 font-mono">→</code> untuk berpindah soal, dan <code className="rounded bg-paper-200 px-1.5 py-0.5 font-mono">R</code> untuk menandai ragu-ragu. Jawaban tersimpan otomatis ke database PostgreSQL.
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
                    <th className="py-2 pr-3">Tanggal</th>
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
                      <td className="py-2.5 pr-3 font-medium text-ink-900">
                        {formatDateId(h.startedAt)}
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
