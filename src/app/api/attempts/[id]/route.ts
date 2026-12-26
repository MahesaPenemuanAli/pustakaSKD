import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { examAttempts, practicePackages, questions, type OptionKey } from '@/db/schema';
import { eq, inArray } from 'drizzle-orm';
import { requireUser } from '@/lib/auth';
import { calculateExamScore } from '@/lib/skd';

const patchSchema = z.object({
  answers: z.record(z.enum(['A', 'B', 'C', 'D', 'E'])).optional(),
  flaggedIds: z.array(z.number().int()).optional(),
});

function mergeAnswersRespectingLock(
  existing: Record<string, OptionKey>,
  incoming: Record<string, OptionKey>,
  mode: 'TRYOUT_SKD' | 'LATIHAN'
): Record<string, OptionKey> {
  if (mode === 'TRYOUT_SKD') {
    return { ...existing, ...incoming };
  }
  // Mode LATIHAN: jawaban yang sudah diklik/disimpan tidak dapat diubah lagi
  const merged: Record<string, OptionKey> = { ...existing };
  for (const [qId, opt] of Object.entries(incoming)) {
    if (!merged[qId]) {
      merged[qId] = opt;
    }
  }
  return merged;
}

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireUser();
    const attemptId = Number(params.id);
    if (!attemptId) {
      return NextResponse.json({ error: 'ID sesi tidak valid.' }, { status: 400 });
    }

    const [attempt] = await db
      .select()
      .from(examAttempts)
      .where(eq(examAttempts.id, attemptId))
      .limit(1);

    if (!attempt || (attempt.userId !== user.userId && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Sesi ujian tidak ditemukan.' }, { status: 404 });
    }

    let pkg = null;
    if (attempt.packageId) {
      const [foundPkg] = await db
        .select()
        .from(practicePackages)
        .where(eq(practicePackages.id, attempt.packageId))
        .limit(1);
      pkg = foundPkg || null;
    }

    const qIds = attempt.questionIds || [];
    const rawQuestions =
      qIds.length > 0
        ? await db.select().from(questions).where(inArray(questions.id, qIds))
        : [];

    const byId = new Map(rawQuestions.map((q) => [q.id, q]));
    const showSolutions =
      attempt.status === 'COMPLETED' || Boolean(pkg?.showInstantExplanation);

    const orderedQuestions = qIds
      .map((id) => byId.get(id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q))
      .map((q) => ({
        id: q.id,
        category: q.category,
        subtopic: q.subtopic,
        difficulty: q.difficulty,
        questionText: q.questionText,
        questionImages: q.questionImages || [],
        options: q.options.map((opt) => ({
          key: opt.key,
          text: opt.text,
          ...(opt.images && opt.images.length > 0 ? { images: opt.images } : {}),
          ...(showSolutions ? { score: opt.score } : {}),
        })),
        ...(showSolutions
          ? {
              correctOption: q.correctOption,
              explanation: q.explanation,
            }
          : {}),
      }));

    return NextResponse.json({
      attempt,
      packageInfo: pkg
        ? {
            id: pkg.id,
            title: pkg.title,
            passingScore: pkg.passingScore,
            showInstantExplanation: pkg.showInstantExplanation,
          }
        : null,
      questions: orderedQuestions,
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }
    console.error('Get attempt error:', err);
    return NextResponse.json({ error: 'Gagal memuat detail ujian.' }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireUser();
    const attemptId = Number(params.id);
    const [attempt] = await db
      .select()
      .from(examAttempts)
      .where(eq(examAttempts.id, attemptId))
      .limit(1);

    if (!attempt || attempt.userId !== user.userId) {
      return NextResponse.json({ error: 'Sesi ujian tidak ditemukan.' }, { status: 404 });
    }

    if (attempt.status === 'COMPLETED') {
      return NextResponse.json({ error: 'Sesi ujian sudah selesai.' }, { status: 400 });
    }

    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Data jawaban tidak valid.' }, { status: 400 });
    }

    const nextAnswers: Record<string, OptionKey> = parsed.data.answers
      ? mergeAnswersRespectingLock(attempt.answers || {}, parsed.data.answers, attempt.mode)
      : attempt.answers;

    const nextFlagged = parsed.data.flaggedIds ?? attempt.flaggedIds;

    const [updated] = await db
      .update(examAttempts)
      .set({
        answers: nextAnswers,
        flaggedIds: nextFlagged,
      })
      .where(eq(examAttempts.id, attemptId))
      .returning();

    return NextResponse.json({ attempt: updated });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED')) {
      return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Gagal menyimpan progres jawaban.' }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireUser();
    const attemptId = Number(params.id);
    const [attempt] = await db
      .select()
      .from(examAttempts)
      .where(eq(examAttempts.id, attemptId))
      .limit(1);

    if (!attempt || attempt.userId !== user.userId) {
      return NextResponse.json({ error: 'Sesi ujian tidak ditemukan.' }, { status: 404 });
    }

    if (attempt.status === 'COMPLETED') {
      return NextResponse.json({ attempt });
    }

    let finalAnswers = attempt.answers || {};
    try {
      const body = await req.json();
      if (body?.answers && typeof body.answers === 'object') {
        finalAnswers = mergeAnswersRespectingLock(finalAnswers, body.answers, attempt.mode);
      }
    } catch {
      // Optional body
    }

    let customPassingScore: number | null = null;
    if (attempt.packageId) {
      const [pkg] = await db
        .select({ passingScore: practicePackages.passingScore })
        .from(practicePackages)
        .where(eq(practicePackages.id, attempt.packageId))
        .limit(1);
      customPassingScore = pkg?.passingScore ?? null;
    }

    const qIds = attempt.questionIds || [];
    const qList =
      qIds.length > 0
        ? await db.select().from(questions).where(inArray(questions.id, qIds))
        : [];

    const result = calculateExamScore(qList, finalAnswers, attempt.mode, customPassingScore);

    const [completed] = await db
      .update(examAttempts)
      .set({
        status: 'COMPLETED',
        finishedAt: new Date(),
        answers: finalAnswers,
        scoreTwk: result.scoreTwk,
        scoreTiu: result.scoreTiu,
        scoreTkp: result.scoreTkp,
        totalScore: result.totalScore,
        isPassed: result.isPassed,
      })
      .where(eq(examAttempts.id, attemptId))
      .returning();

    return NextResponse.json({ attempt: completed, summary: result });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }
    console.error('Submit attempt error:', err);
    return NextResponse.json({ error: 'Gagal menyelesaikan ujian.' }, { status: 500 });
  }
}
