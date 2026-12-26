import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { materials } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { requireAdmin } from '@/lib/auth';

const updateSchema = z.object({
  title: z.string().min(3).max(180).optional(),
  category: z.enum(['TWK', 'TIU', 'TKP']).optional(),
  subtopic: z.string().min(1).max(100).optional(),
  summary: z.string().max(400).optional(),
  content: z.string().min(10).optional(),
  readMinutes: z.number().int().min(1).max(120).optional(),
  orderIndex: z.number().int().min(0).optional(),
  isPublished: z.boolean().optional(),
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
      .update(materials)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(materials.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: 'Materi tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json({ material: updated });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: 'Akses khusus Admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Gagal memperbarui materi.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin();
    const id = Number(params.id);
    await db.delete(materials).where(eq(materials.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: 'Akses khusus Admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Gagal menghapus materi.' }, { status: 500 });
  }
}
