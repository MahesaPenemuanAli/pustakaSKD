import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { questions } from '@/db/schema';
import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { requireAdmin } from '@/lib/auth';

const optionSchema = z.object({
  key: z.enum(['A', 'B', 'C', 'D', 'E']),
  text: z.string().min(1, 'Teks opsi wajib diisi'),
  score: z.number().int().min(0).max(5),
});

const questionSchema = z.object({
  category: z.enum(['TWK', 'TIU', 'TKP']),
  subtopic: z.string().min(1).max(100).default('Umum'),
  difficulty: z.enum(['MUDAH', 'SEDANG', 'SULIT']).default('SEDANG'),
  questionText: z.string().min(5, 'Teks soal minimal 5 karakter'),
  options: z.array(optionSchema).min(2, 'Minimal 2 opsi jawaban').max(5),
  correctOption: z.enum(['A', 'B', 'C', 'D', 'E']).nullable().optional(),
  explanation: z.string().optional().default(''),
});

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const search = searchParams.get('q')?.trim();
    const page = Math.max(1, Number(searchParams.get('page') || 1));
    const pageSize = Math.min(100, Math.max(10, Number(searchParams.get('pageSize') || 25)));

    const filters = [];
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

    const items = await db
      .select()
      .from(questions)
      .where(whereClause)
      .orderBy(desc(questions.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    const [{ value: total }] = await db
      .select({ value: count() })
      .from(questions)
      .where(whereClause);

    const [{ value: twkCount }] = await db
      .select({ value: count() })
      .from(questions)
      .where(eq(questions.category, 'TWK'));
    const [{ value: tiuCount }] = await db
      .select({ value: count() })
      .from(questions)
      .where(eq(questions.category, 'TIU'));
    const [{ value: tkpCount }] = await db
      .select({ value: count() })
      .from(questions)
      .where(eq(questions.category, 'TKP'));

    return NextResponse.json({
      questions: items,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
      stats: { TWK: twkCount, TIU: tiuCount, TKP: tkpCount, total: twkCount + tiuCount + tkpCount },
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
      ...opt,
      score:
        data.category === 'TKP'
          ? opt.score
          : data.correctOption === opt.key
            ? 5
            : 0,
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
        questionText: data.questionText.trim(),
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
