import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { practicePackages } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { requireAdmin } from '@/lib/auth';

const updateSchema = z.object({
  title: z.string().min(3).max(140).optional(),
  description: z.string().max(500).optional(),
  category: z.enum(['CAMPURAN', 'TWK', 'TIU', 'TKP']).optional(),
  subtopic: z.string().max(100).nullable().optional(),
  questionCount: z.number().int().min(1).max(150).optional(),
  durationMinutes: z.number().int().min(1).max(240).optional(),
  shuffleQuestions: z.boolean().optional(),
  showInstantExplanation: z.boolean().optional(),
  passingScore: z.number().int().min(0).max(750).nullable().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin();
    const id = Number(params.id);
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const [updated] = await db
      .update(practicePackages)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(practicePackages.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: 'Paket tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json({ package: updated });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: 'Akses khusus Admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Gagal memperbarui paket latihan.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin();
    const id = Number(params.id);
    await db.delete(practicePackages).where(eq(practicePackages.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: 'Akses khusus Admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Gagal menghapus paket latihan.' }, { status: 500 });
  }
}
