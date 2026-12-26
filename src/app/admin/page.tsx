import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import { AdminStudio } from '@/components/AdminStudio';

export const dynamic = 'force-dynamic';

export default async function AdminPage({
  searchParams,
}: {
  searchParams: { tab?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'ADMIN') redirect('/');

  const validTabs = ['questions', 'import', 'latihan', 'materi'] as const;
  const initialTab = validTabs.includes(searchParams.tab as typeof validTabs[number])
    ? (searchParams.tab as typeof validTabs[number])
    : 'questions';

  return (
    <div className="min-h-screen bg-paper-100">
      <Navbar user={user} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="border-b border-paper-300 pb-6">
          <p className="font-mono text-xs uppercase tracking-widest text-garuda-600">
            Administrator · Manajemen Konten &amp; Bank Soal
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-ink-950 sm:text-4xl">
            Panel Admin PustakaSKD
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-600">
            Kelola bank soal secara manual maupun impor massal ala Moodle (CSV, JSON, Moodle XML, Aiken, GIFT), atur paket latihan soal kustom (jumlah soal &amp; durasi), serta kelola modul materi.
          </p>
        </div>

        <AdminStudio initialTab={initialTab} />
      </main>
    </div>
  );
}
