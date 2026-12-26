import { NextResponse } from 'next/server';
import { db } from '@/db';
import { materialProgress } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { requireUser } from '@/lib/auth';

export async function POST(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireUser();
    const materialId = Number(params.id);

    const [existing] = await db
      .select()
      .from(materialProgress)
      .where(
        and(
          eq(materialProgress.userId, user.userId),
          eq(materialProgress.materialId, materialId)
        )
      )
      .limit(1);

    if (existing) {
      await db.delete(materialProgress).where(eq(materialProgress.id, existing.id));
      return NextResponse.json({ completed: false });
    }

    await db.insert(materialProgress).values({
      userId: user.userId,
      materialId,
    });
    return NextResponse.json({ completed: true });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Gagal memperbarui progres baca.' }, { status: 500 });
  }
}
