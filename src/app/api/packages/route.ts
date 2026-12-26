import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { practicePackages, questions } from '@/db/schema';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { getCurrentUser, requireAdmin } from '@/lib/auth';
import { SKD_CONFIG } from '@/lib/skd';

const packageSchema = z.object({
  title: z.string().min(3, 'Judul minimal 3 karakter').max(140),
  description: z.string().max(500).optional().default(''),
  type: z.enum(['TRYOUT_SKD', 'LATIHAN']).optional().default('LATIHAN'),
  category: z.enum(['CAMPURAN', 'TWK', 'TIU', 'TKP']).default('CAMPURAN'),
  subtopic: z.string().max(100).nullable().optional(),
  questionCount: z.number().int().min(1, 'Minimal 1 soal').max(150, 'Maksimal 150 soal').optional(),
  durationMinutes: z.number().int().min(1, 'Minimal 1 menit').max(240, 'Maksimal 240 menit').optional(),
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
    const typeFilter = searchParams.get('type'); // 'TRYOUT_SKD' | 'LATIHAN' | null

    const filters = [];
    if (!includeInactive) {
      filters.push(eq(practicePackages.isActive, true));
    }
    if (typeFilter === 'TRYOUT_SKD' || typeFilter === 'LATIHAN') {
      filters.push(eq(practicePackages.type, typeFilter));
    }

    const list = await db
      .select()
      .from(practicePackages)
      .where(filters.length > 0 ? and(...filters) : undefined)
      .orderBy(
        typeFilter === 'TRYOUT_SKD' ? asc(practicePackages.id) : desc(practicePackages.createdAt)
      );

    // Aggregate per-package question counts by category (TWK/TIU/TKP)
    const grouped = await db
      .select({
        packageId: questions.packageId,
        category: questions.category,
        cnt: sql<number>`count(*)::int`,
      })
      .from(questions)
      .groupBy(questions.packageId, questions.category);

    const statsByPkg = new Map<number, { TWK: number; TIU: number; TKP: number }>();
    for (const row of grouped) {
      if (!row.packageId) continue;
      const cur = statsByPkg.get(row.packageId) || { TWK: 0, TIU: 0, TKP: 0 };
      cur[row.category] = Number(row.cnt) || 0;
      statsByPkg.set(row.packageId, cur);
    }

    const enriched = list.map((p) => {
      const s = statsByPkg.get(p.id) || { TWK: 0, TIU: 0, TKP: 0 };
      const total = s.TWK + s.TIU + s.TKP;
      const isReady =
        p.type === 'TRYOUT_SKD'
          ? s.TWK >= SKD_CONFIG.QUOTA.TWK &&
            s.TIU >= SKD_CONFIG.QUOTA.TIU &&
            s.TKP >= SKD_CONFIG.QUOTA.TKP
          : true;

      return {
        ...p,
        stats: { ...s, total, isReady },
      };
    });

    return NextResponse.json({ packages: enriched });
  } catch (err) {
    console.error('Get packages error:', err);
    return NextResponse.json({ error: 'Gagal memuat paket.' }, { status: 500 });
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

    const data = parsed.data;
    const isTryout = data.type === 'TRYOUT_SKD';

    const [created] = await db
      .insert(practicePackages)
      .values({
        title: data.title.trim(),
        description: data.description.trim(),
        type: data.type,
        category: isTryout ? 'CAMPURAN' : data.category,
        subtopic: isTryout ? null : data.subtopic?.trim() || null,
        questionCount: isTryout ? SKD_CONFIG.TOTAL_QUESTIONS : data.questionCount ?? 20,
        durationMinutes: isTryout ? SKD_CONFIG.DURATION_MINUTES : data.durationMinutes ?? 20,
        shuffleQuestions: data.shuffleQuestions,
        showInstantExplanation: isTryout ? false : data.showInstantExplanation,
        passingScore: isTryout ? 311 : data.passingScore ?? null,
        isActive: data.isActive,
        createdById: admin.userId,
      })
      .returning();

    return NextResponse.json({ package: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: 'Akses khusus Admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Gagal membuat paket.' }, { status: 500 });
  }
}
