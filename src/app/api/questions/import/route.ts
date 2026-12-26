import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { questions } from '@/db/schema';
import { requireAdmin } from '@/lib/auth';
import { parseQuestionsByFormat, type ImportFormat } from '@/lib/importers';

const importSchema = z.object({
  format: z.enum(['CSV', 'JSON', 'MOODLE_XML', 'AIKEN', 'GIFT']),
  content: z.string().min(5, 'Konten file tidak boleh kosong'),
  defaultCategory: z.enum(['TWK', 'TIU', 'TKP']).optional().default('TWK'),
  usageScope: z.enum(['TRYOUT', 'LATIHAN', 'SEMUA']).optional().default('SEMUA'),
  packageId: z.number().int().positive().nullable().optional(),
  dryRun: z.boolean().optional().default(true),
});

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = importSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const { format, content, defaultCategory, usageScope, packageId, dryRun } = parsed.data;
    const result = parseQuestionsByFormat(format as ImportFormat, content, defaultCategory);

    if (dryRun) {
      return NextResponse.json({
        preview: result.questions,
        count: result.questions.length,
        errors: result.errors,
      });
    }

    if (result.questions.length === 0) {
      return NextResponse.json(
        { error: result.errors[0] || 'Tidak ada soal valid yang dapat diimpor.', errors: result.errors },
        { status: 400 }
      );
    }

    const inserted = await db
      .insert(questions)
      .values(
        result.questions.map((q) => ({
          category: q.category,
          subtopic: q.subtopic,
          difficulty: q.difficulty,
          usageScope,
          packageId: packageId ?? null,
          questionText: q.questionText,
          questionImages: q.questionImages ?? [],
          options: q.options,
          correctOption: q.correctOption,
          explanation: q.explanation,
          sourceFormat: q.sourceFormat,
        }))
      )
      .returning({ id: questions.id });

    return NextResponse.json(
      {
        importedCount: inserted.length,
        errors: result.errors,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: 'Akses khusus Admin.' }, { status: 403 });
    }
    console.error('Import error:', err);
    return NextResponse.json({ error: 'Gagal memproses impor soal.' }, { status: 500 });
  }
}
