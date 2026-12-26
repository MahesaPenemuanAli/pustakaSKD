import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { questions } from '@/db/schema';
import { and, count, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import { requireAdmin } from '@/lib/auth';

const imageSchema = z.object({
  url: z.string().min(5, 'URL atau data gambar tidak valid'),
  alt: z.string().optional(),
});

const optionSchema = z
  .object({
    key: z.enum(['A', 'B', 'C', 'D', 'E']),
    text: z.string().optional().default(''),
    score: z.number().int().min(0).max(5),
    images: z.array(imageSchema).optional().default([]),
  })
  .refine((opt) => opt.text.trim().length > 0 || (opt.images && opt.images.length > 0), {
    message: 'Setiap opsi wajib memiliki teks atau gambar',
  });

const questionSchema = z
  .object({
    category: z.enum(['TWK', 'TIU', 'TKP']),
    subtopic: z.string().min(1).max(100).default('Umum'),
    difficulty: z.enum(['MUDAH', 'SEDANG', 'SULIT']).default('SEDANG'),
    usageScope: z.enum(['TRYOUT', 'LATIHAN', 'SEMUA']).default('SEMUA'),
    packageId: z.number().int().positive().nullable().optional(),
    questionText: z.string().optional().default(''),
    questionImages: z.array(imageSchema).optional().default([]),
    options: z.array(optionSchema).min(2, 'Minimal 2 opsi jawaban').max(5),
    correctOption: z.enum(['A', 'B', 'C', 'D', 'E']).nullable().optional(),
    explanation: z.string().optional().default(''),
  })
  .refine(
    (q) => q.questionText.trim().length >= 3 || (q.questionImages && q.questionImages.length > 0),
    { message: 'Isi teks soal minimal 3 karakter atau unggah minimal 1 gambar soal' }
  );

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const scope = searchParams.get('scope'); // 'TRYOUT' | 'LATIHAN' | ''
    const packageIdParam = searchParams.get('packageId');
    const packageId = packageIdParam ? Number(packageIdParam) : null;
    const search = searchParams.get('q')?.trim();
    const page = Math.max(1, Number(searchParams.get('page') || 1));
    const pageSize = Math.min(100, Math.max(10, Number(searchParams.get('pageSize') || 25)));

    const filters = [];
    if (packageId) {
      filters.push(eq(questions.packageId, packageId));
    } else if (scope === 'TRYOUT') {
      filters.push(inArray(questions.usageScope, ['TRYOUT', 'SEMUA']));
    } else if (scope === 'LATIHAN') {
      filters.push(inArray(questions.usageScope, ['LATIHAN', 'SEMUA']));
    }

    if (category && ['TWK', 'TIU', 'TKP'].includes(category)) {
      filters.push(eq(questions.category, category as 'TWK' | 'TIU' | 'TKP'));
    }
    if (search) {
      filters.push(
        or(
          ilike(questions.questionText, `%${search}%`),
          ilike(questions.subtopic, `%${search}%`)
        )
      );
    }

    const whereClause = filters.length > 0 ? and(...filters) : undefined;

    const baseScopeCond = packageId
      ? eq(questions.packageId, packageId)
      : scope === 'TRYOUT'
        ? inArray(questions.usageScope, ['TRYOUT', 'SEMUA'])
        : scope === 'LATIHAN'
          ? inArray(questions.usageScope, ['LATIHAN', 'SEMUA'])
          : undefined;

    const [
      items,
      [{ value: total }],
      [{ value: twkCount }],
      [{ value: tiuCount }],
      [{ value: tkpCount }],
      [{ value: latihanTotal }],
    ] = await Promise.all([
      db
        .select()
        .from(questions)
        .where(whereClause)
        .orderBy(desc(questions.id))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db.select({ value: count() }).from(questions).where(whereClause),
      db
        .select({ value: count() })
        .from(questions)
        .where(
          baseScopeCond ? and(eq(questions.category, 'TWK'), baseScopeCond) : eq(questions.category, 'TWK')
        ),
      db
        .select({ value: count() })
        .from(questions)
        .where(
          baseScopeCond ? and(eq(questions.category, 'TIU'), baseScopeCond) : eq(questions.category, 'TIU')
        ),
      db
        .select({ value: count() })
        .from(questions)
        .where(
          baseScopeCond ? and(eq(questions.category, 'TKP'), baseScopeCond) : eq(questions.category, 'TKP')
        ),
      db
        .select({ value: count() })
        .from(questions)
        .where(inArray(questions.usageScope, ['LATIHAN', 'SEMUA'])),
    ]);

    return NextResponse.json({
      questions: items,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
      stats: { TWK: twkCount, TIU: tiuCount, TKP: tkpCount, total: twkCount + tiuCount + tkpCount },
      latihanTotal,
    });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: 'Akses khusus Admin.' }, { status: 403 });
    }
    console.error('Get questions error:', err);
    return NextResponse.json({ error: 'Gagal memuat bank soal.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = questionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const data = parsed.data;
    const normalizedOptions = data.options.map((opt) => ({
      key: opt.key,
      text: opt.text.trim() || opt.key,
      score:
        data.category === 'TKP'
          ? opt.score
          : data.correctOption === opt.key
            ? 5
            : 0,
      ...(opt.images && opt.images.length > 0 ? { images: opt.images } : {}),
    }));

    const bestOption =
      data.category === 'TKP'
        ? normalizedOptions.reduce((b, c) => (c.score > b.score ? c : b), normalizedOptions[0]).key
        : data.correctOption || normalizedOptions[0].key;

    const [created] = await db
      .insert(questions)
      .values({
        category: data.category,
        subtopic: data.subtopic.trim(),
        difficulty: data.difficulty,
        usageScope: data.usageScope,
        packageId: data.packageId ?? null,
        questionText: data.questionText.trim() || 'Perhatikan gambar berikut!',
        questionImages: data.questionImages || [],
        options: normalizedOptions,
        correctOption: bestOption,
        explanation: data.explanation.trim(),
        sourceFormat: 'MANUAL',
      })
      .returning();

    return NextResponse.json({ question: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: 'Akses khusus Admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Gagal menyimpan soal.' }, { status: 500 });
  }
}
