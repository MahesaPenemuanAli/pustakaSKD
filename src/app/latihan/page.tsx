import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { practicePackages } from '@/db/schema';
import { and, desc, eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import { StartExamButton } from '@/components/StartExamButton';
import { Clock, Layers, Shield, Sparkles } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function LatihanPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const packages = await db
    .select()
    .from(practicePackages)
    .where(and(eq(practicePackages.isActive, true), eq(practicePackages.type, 'LATIHAN')))
    .orderBy(desc(practicePackages.createdAt));

  return (
    <div className="min-h-screen bg-paper-100">
      <Navbar user={user} />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="flex flex-col justify-between gap-4 border-b border-paper-300 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-ink-500">
              Latihan Terarah · Kustom Admin
            </p>
            <h1 className="mt-1 font-serif text-3xl font-medium text-ink-950 sm:text-4xl">
              Paket Latihan Soal
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-ink-600">
              Jumlah soal, durasi waktu, kategori subtes, dan mode pembahasan tiap paket dapat disesuaikan sepenuhnya melalui Panel Admin.
            </p>
          </div>
          {user.role === 'ADMIN' ? (
            <Link
              href="/admin?tab=latihan"
              className="inline-flex items-center gap-1.5 rounded-md border border-ink-900 bg-white px-3.5 py-2 text-xs font-semibold text-ink-950 transition-colors hover:bg-ink-900 hover:text-white"
            >
              <Shield className="h-3.5 w-3.5" />
              Atur Paket di Admin
            </Link>
          ) : null}
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {packages.map((pkg) => (
            <article
              key={pkg.id}
              className="flex flex-col justify-between rounded-lg border border-paper-300 bg-white p-6 transition-colors hover:border-ink-400"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded border border-paper-300 bg-paper-50 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-800">
                    {pkg.category}
                    {pkg.subtopic ? ` · ${pkg.subtopic}` : ''}
                  </span>
                  {pkg.showInstantExplanation ? (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                      <Sparkles className="h-3 w-3" />
                      Pembahasan Langsung
                    </span>
                  ) : (
                    <span className="rounded bg-paper-100 px-2 py-0.5 text-[11px] font-medium text-ink-500">
                      Mode Ujian
                    </span>
                  )}
                </div>

                <h2 className="mt-3 font-serif text-xl font-medium text-ink-950">{pkg.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-600">
                  {pkg.description || 'Latihan soal terstruktur untuk meningkatkan akurasi dan kecepatan menjawab.'}
                </p>

                <dl className="mt-4 flex flex-wrap gap-4 border-t border-paper-200 pt-4 font-mono text-xs text-ink-700">
                  <div className="flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-ink-400" />
                    <span>{pkg.questionCount} Soal</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-ink-400" />
                    <span>{pkg.durationMinutes} Menit</span>
                  </div>
                  {pkg.passingScore ? (
                    <div className="text-ink-500">Target Skor ≥ {pkg.passingScore}</div>
                  ) : null}
                </dl>
              </div>

              <div className="mt-5 pt-2">
                <StartExamButton
                  mode="LATIHAN"
                  packageId={pkg.id}
                  label="Mulai Latihan"
                  variant="secondary"
                  className="w-full"
                />
              </div>
            </article>
          ))}
        </div>

        {packages.length === 0 ? (
          <div className="mt-8 rounded-lg border border-paper-300 bg-white p-12 text-center">
            <p className="text-sm font-medium text-ink-700">Belum ada paket latihan soal aktif.</p>
            <p className="mt-1 text-xs text-ink-500">
              Admin dapat membuat paket latihan dengan jumlah soal dan waktu kustom melalui Panel Admin.
            </p>
          </div>
        ) : null}
      </main>
    </div>
  );
}
