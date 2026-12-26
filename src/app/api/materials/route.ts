import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { materialProgress, materials } from '@/db/schema';
import { asc, eq } from 'drizzle-orm';
import { getCurrentUser, requireAdmin } from '@/lib/auth';

const materialSchema = z.object({
  title: z.string().min(3, 'Judul minimal 3 karakter').max(180),
  category: z.enum(['TWK', 'TIU', 'TKP']),
  subtopic: z.string().min(1).max(100).default('Umum'),
  summary: z.string().max(400).optional().default(''),
  content: z.string().min(10, 'Konten materi minimal 10 karakter'),
  readMinutes: z.number().int().min(1).max(120).optional().default(8),
  orderIndex: z.number().int().min(0).optional().default(0),
  isPublished: z.boolean().optional().default(true),
});

function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 70) +
    '-' +
    Math.floor(1000 + Math.random() * 9000)
  );
}

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(req.url);
    const includeAll = searchParams.get('all') === 'true' && user?.role === 'ADMIN';

    const list = includeAll
      ? await db.select().from(materials).orderBy(asc(materials.orderIndex), asc(materials.id))
      : await db
          .select()
          .from(materials)
          .where(eq(materials.isPublished, true))
          .orderBy(asc(materials.orderIndex), asc(materials.id));

    let completedIds = new Set<number>();
    if (user) {
      const progress = await db
        .select({ materialId: materialProgress.materialId })
        .from(materialProgress)
        .where(eq(materialProgress.userId, user.userId));
      completedIds = new Set(progress.map((p) => p.materialId));
    }

    return NextResponse.json({
      materials: list.map((m) => ({
        ...m,
        isCompleted: completedIds.has(m.id),
      })),
    });
  } catch (err) {
    console.error('Get materials error:', err);
    return NextResponse.json({ error: 'Gagal memuat materi belajar.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = materialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const [created] = await db
      .insert(materials)
      .values({
        ...parsed.data,
        slug: slugify(parsed.data.title),
      })
      .returning();

    return NextResponse.json({ material: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: 'Akses khusus Admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Gagal membuat materi.' }, { status: 500 });
  }
}
