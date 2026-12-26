import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { examAttempts, practicePackages, questions } from '@/db/schema';
import { and, desc, eq, ilike, inArray } from 'drizzle-orm';
import { requireUser } from '@/lib/auth';
import { SKD_CONFIG } from '@/lib/skd';

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const startSchema = z.object({
  mode: z.enum(['TRYOUT_SKD', 'LATIHAN']),
  packageId: z.number().int().positive().optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const list = await db
      .select()
      .from(examAttempts)
      .where(eq(examAttempts.userId, user.userId))
      .orderBy(desc(examAttempts.startedAt))
      .limit(30);

    return NextResponse.json({ attempts: list });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Gagal memuat riwayat ujian.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = startSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Permintaan memulai sesi tidak valid.' }, { status: 400 });
    }

    const { mode, packageId } = parsed.data;

    if (mode === 'TRYOUT_SKD') {
      let targetPkg = null;
      if (packageId) {
        const [found] = await db
          .select()
          .from(practicePackages)
          .where(
            and(
              eq(practicePackages.id, packageId),
              eq(practicePackages.type, 'TRYOUT_SKD'),
              eq(practicePackages.isActive, true)
            )
          )
          .limit(1);
        if (!found) {
          return NextResponse.json(
            { error: 'Paket Tryout SKD tidak ditemukan atau sedang nonaktif.' },
            { status: 404 }
          );
        }
        targetPkg = found;
      } else {
        const [firstActive] = await db
          .select()
          .from(practicePackages)
          .where(and(eq(practicePackages.type, 'TRYOUT_SKD'), eq(practicePackages.isActive, true)))
          .limit(1);
        targetPkg = firstActive || null;
      }

      const poolFilter = targetPkg
        ? eq(questions.packageId, targetPkg.id)
        : inArray(questions.usageScope, ['TRYOUT', 'SEMUA']);

      const [twkAll, tiuAll, tkpAll] = await Promise.all([
        db
          .select({ id: questions.id })
          .from(questions)
          .where(and(eq(questions.category, 'TWK'), poolFilter)),
        db
          .select({ id: questions.id })
          .from(questions)
          .where(and(eq(questions.category, 'TIU'), poolFilter)),
        db
          .select({ id: questions.id })
          .from(questions)
          .where(and(eq(questions.category, 'TKP'), poolFilter)),
      ]);

      if (
        twkAll.length < SKD_CONFIG.QUOTA.TWK ||
        tiuAll.length < SKD_CONFIG.QUOTA.TIU ||
        tkpAll.length < SKD_CONFIG.QUOTA.TKP
      ) {
        return NextResponse.json(
          {
            error: `Soal pada ${targetPkg ? `"${targetPkg.title}"` : 'Tryout SKD'} belum mencukupi kuota 110 soal. Tersedia: TWK ${twkAll.length}/30, TIU ${tiuAll.length}/35, TKP ${tkpAll.length}/45.`,
          },
          { status: 400 }
        );
      }

      const shouldShuffle = targetPkg ? targetPkg.shuffleQuestions : true;
      const selectedTwk = (shouldShuffle ? shuffleArray(twkAll) : twkAll)
        .slice(0, SKD_CONFIG.QUOTA.TWK)
        .map((q) => q.id);
      const selectedTiu = (shouldShuffle ? shuffleArray(tiuAll) : tiuAll)
        .slice(0, SKD_CONFIG.QUOTA.TIU)
        .map((q) => q.id);
      const selectedTkp = (shouldShuffle ? shuffleArray(tkpAll) : tkpAll)
        .slice(0, SKD_CONFIG.QUOTA.TKP)
        .map((q) => q.id);
      const questionIds = [...selectedTwk, ...selectedTiu, ...selectedTkp];

      const [attempt] = await db
        .insert(examAttempts)
        .values({
          userId: user.userId,
          packageId: targetPkg?.id ?? null,
          mode: 'TRYOUT_SKD',
          title: targetPkg?.title || 'Tryout SKD CPNS 110 Soal (Standar CAT BKN)',
          status: 'IN_PROGRESS',
          durationSeconds: SKD_CONFIG.DURATION_SECONDS,
          questionIds,
          answers: {},
          flaggedIds: [],
        })
        .returning();

      return NextResponse.json({ attempt }, { status: 201 });
    }

    // Mode LATIHAN Kustom
    if (!packageId) {
      return NextResponse.json({ error: 'ID paket latihan wajib dipilih.' }, { status: 400 });
    }

    const [pkg] = await db
      .select()
      .from(practicePackages)
      .where(
        and(
          eq(practicePackages.id, packageId),
          eq(practicePackages.type, 'LATIHAN'),
          eq(practicePackages.isActive, true)
        )
      )
      .limit(1);

    if (!pkg) {
      return NextResponse.json({ error: 'Paket latihan tidak ditemukan atau nonaktif.' }, { status: 404 });
    }

    const filters = [inArray(questions.usageScope, ['LATIHAN', 'SEMUA'])];
    if (pkg.category !== 'CAMPURAN') {
      filters.push(eq(questions.category, pkg.category));
    }
    if (pkg.subtopic && pkg.subtopic.trim().length > 0) {
      filters.push(ilike(questions.subtopic, `%${pkg.subtopic.trim()}%`));
    }

    const pool = await db
      .select({ id: questions.id })
      .from(questions)
      .where(and(...filters));

    if (pool.length === 0) {
      return NextResponse.json(
        { error: 'Belum ada soal Latihan yang sesuai dengan kategori/subtopik paket ini.' },
        { status: 400 }
      );
    }

    const ordered = pkg.shuffleQuestions ? shuffleArray(pool) : pool;
    const questionIds = ordered.slice(0, pkg.questionCount).map((q) => q.id);

    const [attempt] = await db
      .insert(examAttempts)
      .values({
        userId: user.userId,
        packageId: pkg.id,
        mode: 'LATIHAN',
        title: pkg.title,
        status: 'IN_PROGRESS',
        durationSeconds: pkg.durationMinutes * 60,
        questionIds,
        answers: {},
        flaggedIds: [],
      })
      .returning();

    return NextResponse.json({ attempt }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }
    console.error('Start attempt error:', err);
    return NextResponse.json({ error: 'Gagal memulai sesi ujian.' }, { status: 500 });
  }
}
