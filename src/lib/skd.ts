import type { OptionKey, QuestionCategory, QuestionOption } from '@/db/schema';

export const SKD_CONFIG = {
  TOTAL_QUESTIONS: 110,
  DURATION_MINUTES: 100,
  DURATION_SECONDS: 100 * 60,
  QUOTA: {
    TWK: 30,
    TIU: 35,
    TKP: 45,
  },
  PASSING_GRADE: {
    TWK: 65,
    TIU: 80,
    TKP: 166,
  },
  MAX_SCORE: {
    TWK: 150,
    TIU: 175,
    TKP: 225,
    TOTAL: 550,
  },
} as const;

export const CATEGORY_LABELS: Record<QuestionCategory, { short: string; full: string; description: string }> = {
  TWK: {
    short: 'TWK',
    full: 'Tes Wawasan Kebangsaan',
    description: 'Nasionalisme, Integritas, Bela Negara, Pilar Negara, dan Bahasa Negara',
  },
  TIU: {
    short: 'TIU',
    full: 'Tes Intelegensi Umum',
    description: 'Kemampuan Verbal, Numerik, dan Penalaran Logis/Figural',
  },
  TKP: {
    short: 'TKP',
    full: 'Tes Karakteristik Pribadi',
    description: 'Pelayanan Publik, Jejaring Kerja, Sosial Budaya, TIK, Profesionalisme, Anti-Radikalisme',
  },
};

export interface ScorableQuestion {
  id: number;
  category: QuestionCategory;
  options: QuestionOption[];
  correctOption: OptionKey | null;
}

export interface ScoreResult {
  scoreTwk: number;
  scoreTiu: number;
  scoreTkp: number;
  totalScore: number;
  isPassed: boolean;
  twkPassed: boolean;
  tiuPassed: boolean;
  tkpPassed: boolean;
  answeredCount: number;
  correctCount: number;
}

export function calculateExamScore(
  questionList: ScorableQuestion[],
  answers: Record<string, OptionKey>,
  mode: 'TRYOUT_SKD' | 'LATIHAN',
  customPassingScore?: number | null
): ScoreResult {
  let scoreTwk = 0;
  let scoreTiu = 0;
  let scoreTkp = 0;
  let answeredCount = 0;
  let correctCount = 0;

  for (const q of questionList) {
    const selected = answers[String(q.id)];
    if (!selected) continue;
    answeredCount += 1;

    const chosenOpt = q.options.find((o) => o.key === selected);
    if (!chosenOpt) continue;

    if (q.category === 'TKP') {
      const pts = Number(chosenOpt.score) || 0;
      scoreTkp += pts;
      if (pts === 5) correctCount += 1;
    } else if (q.category === 'TWK') {
      const isCorrect = q.correctOption ? selected === q.correctOption : chosenOpt.score > 0;
      if (isCorrect) {
        scoreTwk += 5;
        correctCount += 1;
      }
    } else if (q.category === 'TIU') {
      const isCorrect = q.correctOption ? selected === q.correctOption : chosenOpt.score > 0;
      if (isCorrect) {
        scoreTiu += 5;
        correctCount += 1;
      }
    }
  }

  const totalScore = scoreTwk + scoreTiu + scoreTkp;
  const twkPassed = scoreTwk >= SKD_CONFIG.PASSING_GRADE.TWK;
  const tiuPassed = scoreTiu >= SKD_CONFIG.PASSING_GRADE.TIU;
  const tkpPassed = scoreTkp >= SKD_CONFIG.PASSING_GRADE.TKP;

  let isPassed = false;
  if (mode === 'TRYOUT_SKD') {
    isPassed = twkPassed && tiuPassed && tkpPassed;
  } else {
    const maxPossible = questionList.length * 5;
    const threshold = customPassingScore ?? Math.round(maxPossible * 0.65);
    isPassed = totalScore >= threshold;
  }

  return {
    scoreTwk,
    scoreTiu,
    scoreTkp,
    totalScore,
    isPassed,
    twkPassed,
    tiuPassed,
    tkpPassed,
    answeredCount,
    correctCount,
  };
}
