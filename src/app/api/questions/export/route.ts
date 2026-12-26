import { NextResponse } from 'next/server';
import { db } from '@/db';
import { questions } from '@/db/schema';
import { desc } from 'drizzle-orm';
import { requireAdmin } from '@/lib/auth';

function csvEscape(val: string | number | null | undefined): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const format = (searchParams.get('format') || 'json').toLowerCase();

    const all = await db.select().from(questions).orderBy(desc(questions.id));

    if (format === 'csv') {
      const header =
        'category,subtopic,difficulty,question_text,option_a,option_b,option_c,option_d,option_e,correct_option,score_a,score_b,score_c,score_d,score_e,explanation';
      const rows = all.map((q) => {
        const opt = (k: string) => q.options.find((o) => o.key === k);
        return [
          q.category,
          q.subtopic,
          q.difficulty,
          q.questionText,
          opt('A')?.text ?? '',
          opt('B')?.text ?? '',
          opt('C')?.text ?? '',
          opt('D')?.text ?? '',
          opt('E')?.text ?? '',
          q.correctOption ?? '',
          opt('A')?.score ?? 0,
          opt('B')?.score ?? 0,
          opt('C')?.score ?? 0,
          opt('D')?.score ?? 0,
          opt('E')?.score ?? 0,
          q.explanation,
        ]
          .map(csvEscape)
          .join(',');
      });

      const csv = [header, ...rows].join('\n');
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="bank-soal-pustaka-skd.csv"',
        },
      });
    }

    return new NextResponse(JSON.stringify(all, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': 'attachment; filename="bank-soal-pustaka-skd.json"',
      },
    });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: 'Akses khusus Admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Gagal mengekspor bank soal.' }, { status: 500 });
  }
}
