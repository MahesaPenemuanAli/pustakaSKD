import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { practicePackages } from '@/db/schema';
import { desc, eq } from 'drizzle-orm';
import { getCurrentUser, requireAdmin } from '@/lib/auth';

const packageSchema = z.object({
  title: z.string().min(3, 'Judul minimal 3 karakter').max(140),
  description: z.string().max(500).optional().default(''),
  category: z.enum(['CAMPURAN', 'TWK', 'TIU', 'TKP']).default('CAMPURAN'),
  subtopic: z.string().max(100).nullable().optional(),
  questionCount: z.number().int().min(1, 'Minimal 1 soal').max(150, 'Maksimal 150 soal'),
  durationMinutes: z.number().int().min(1, 'Minimal 1 menit').max(240, 'Maksimal 240 menit'),
  shuffleQuestions: z.boolean().optional().default(true),
  showInstantExplanation: z.boolean().optional().default(false),
  passingScore: z.number().int().min(0).max(750).nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(req.url);
    const includeInactive = searchParams.get('all') === 'true' && user?.role === 'ADMIN';

    const list = includeInactive
      ? await db.select().from(practicePackages).orderBy(desc(practicePackages.createdAt))
      : await db
          .select()
          .from(practicePackages)
          .where(eq(practicePackages.isActive, true))
          .orderBy(desc(practicePackages.createdAt));

    return NextResponse.json({ packages: list });
  } catch (err) {
    console.error('Get packages error:', err);
    return NextResponse.json({ error: 'Gagal memuat paket latihan.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();
    const parsed = packageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const [created] = await db
      .insert(practicePackages)
      .values({
        ...parsed.data,
        type: 'LATIHAN',
        subtopic: parsed.data.subtopic?.trim() || null,
        passingScore: parsed.data.passingScore ?? null,
        createdById: admin.userId,
      })
      .returning();

    return NextResponse.json({ package: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: 'Akses khusus Admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Gagal membuat paket latihan.' }, { status: 500 });
  }
}
