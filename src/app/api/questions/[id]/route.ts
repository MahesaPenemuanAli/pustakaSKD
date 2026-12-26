import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { questions } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { requireAdmin } from '@/lib/auth';

const imageSchema = z.object({
  url: z.string().min(5),
  alt: z.string().optional(),
});

const updateSchema = z.object({
  category: z.enum(['TWK', 'TIU', 'TKP']).optional(),
  subtopic: z.string().min(1).max(100).optional(),
  difficulty: z.enum(['MUDAH', 'SEDANG', 'SULIT']).optional(),
  usageScope: z.enum(['TRYOUT', 'LATIHAN', 'SEMUA']).optional(),
  packageId: z.number().int().positive().nullable().optional(),
  questionText: z.string().optional(),
  questionImages: z.array(imageSchema).optional(),
  options: z
    .array(
      z.object({
        key: z.enum(['A', 'B', 'C', 'D', 'E']),
        text: z.string(),
        score: z.number().int().min(0).max(5),
        images: z.array(imageSchema).optional(),
      })
    )
    .min(2)
    .max(5)
    .optional(),
  correctOption: z.enum(['A', 'B', 'C', 'D', 'E']).nullable().optional(),
  explanation: z.string().optional(),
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
      .update(questions)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(questions.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: 'Soal tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json({ question: updated });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: 'Akses khusus Admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Gagal memperbarui soal.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin();
    const id = Number(params.id);
    await db.delete(questions).where(eq(questions.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: 'Akses khusus Admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Gagal menghapus soal.' }, { status: 500 });
  }
}
