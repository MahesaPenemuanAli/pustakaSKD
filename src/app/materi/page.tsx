import { redirect } from 'next/navigation';
import { db } from '@/db';
import { materialProgress, materials } from '@/db/schema';
import { asc, eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import { MateriClient } from '@/components/MateriClient';

export const dynamic = 'force-dynamic';

export default async function MateriPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const [list, progress] = await Promise.all([
    db
      .select()
      .from(materials)
      .where(eq(materials.isPublished, true))
      .orderBy(asc(materials.orderIndex), asc(materials.id)),
    db
      .select({ materialId: materialProgress.materialId })
      .from(materialProgress)
      .where(eq(materialProgress.userId, user.userId)),
  ]);

  const completedIds = new Set(progress.map((p) => p.materialId));
  const initialMaterials = list.map((m) => ({
    ...m,
    isCompleted: completedIds.has(m.id),
  }));

  return (
    <div className="min-h-screen bg-paper-100">
      <Navbar user={user} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="border-b border-paper-300 pb-6">
          <p className="font-mono text-xs uppercase tracking-widest text-ink-500">
            Pustaka Ringkas · TWK · TIU · TKP
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-ink-950 sm:text-4xl">
            Materi Persiapan SKD
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-600">
            Ringkasan konseptual, pasal kunci, rumus cepat numerik, dan pola pilihan poin 5 TKP yang dapat ditandai progres bacanya.
          </p>
        </div>

        <MateriClient initialMaterials={initialMaterials} />
      </main>
    </div>
  );
}
