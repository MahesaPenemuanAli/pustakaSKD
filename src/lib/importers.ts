import type {
  OptionKey,
  QuestionCategory,
  QuestionDifficulty,
  QuestionImage,
  QuestionOption,
} from '@/db/schema';

export type ImportFormat = 'CSV' | 'JSON' | 'MOODLE_XML' | 'AIKEN' | 'GIFT';

export interface ParsedQuestionInput {
  category: QuestionCategory;
  subtopic: string;
  difficulty: QuestionDifficulty;
  questionText: string;
  questionImages?: QuestionImage[];
  options: QuestionOption[];
  correctOption: OptionKey | null;
  explanation: string;
  sourceFormat: ImportFormat | 'MANUAL';
}

interface AssetEntry {
  status?: string;
  content_type?: string;
  data_url?: string;
  url?: string;
}

function isValidImageSource(src: string): boolean {
  const s = src.trim();
  return (
    s.startsWith('data:image/') ||
    s.startsWith('http://') ||
    s.startsWith('https://') ||
    s.startsWith('/')
  );
}

function resolveAssetUrl(rawUrl: string, assetsMap?: Record<string, AssetEntry>): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (assetsMap && assetsMap[trimmed]) {
    const asset = assetsMap[trimmed];
    if (asset.data_url && isValidImageSource(asset.data_url)) {
      return asset.data_url;
    }
  }
  return isValidImageSource(trimmed) ? trimmed : '';
}

function extractImages(
  raw: unknown,
  assetsMap?: Record<string, AssetEntry>
): QuestionImage[] {
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : [raw];
  const images: QuestionImage[] = [];

  for (const entry of list) {
    if (typeof entry === 'string') {
      // Mendukung banyak URL dipisah "|" atau newline di CSV
      const parts = entry.startsWith('data:image/') ? [entry] : entry.split(/[|\n]+/);
      for (const p of parts) {
        const resolved = resolveAssetUrl(p, assetsMap);
        if (resolved) images.push({ url: resolved });
      }
    } else if (entry && typeof entry === 'object') {
      const obj = entry as Record<string, unknown>;
      const directDataUrl = typeof obj.data_url === 'string' ? obj.data_url : '';
      const rawUrl =
        typeof obj.url === 'string'
          ? obj.url
          : typeof obj.src === 'string'
            ? obj.src
            : '';
      const resolved = directDataUrl && isValidImageSource(directDataUrl)
        ? directDataUrl.trim()
        : resolveAssetUrl(rawUrl, assetsMap);
      if (resolved) {
        const alt = String(obj.alt || obj.title || '').trim();
        images.push(alt ? { url: resolved, alt } : { url: resolved });
      }
    }
  }

  return images;
}

function buildTkpScores(optionCount: number, rawCorrect: OptionKey, keys: OptionKey[]): number[] {
  if (OPTION_KEYS.includes(rawCorrect) && keys.includes(rawCorrect)) {
    const scores = new Array<number>(optionCount).fill(1);
    let nextScore = 4;
    for (let i = 0; i < optionCount; i++) {
      if (keys[i] === rawCorrect) {
        scores[i] = 5;
      } else {
        scores[i] = Math.max(1, nextScore);
        nextScore = Math.max(1, nextScore - 1);
      }
    }
    return scores;
  }
  return Array.from({ length: optionCount }, (_, i) => Math.max(1, 5 - i));
}

export interface ParseResult {
  questions: ParsedQuestionInput[];
  errors: string[];
}

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

function normalizeCategory(val?: string): QuestionCategory {
  const upper = (val || '').trim().toUpperCase();
  if (upper === 'TWK' || upper === 'TIU' || upper === 'TKP') return upper;
  if (upper.includes('KEBANGSAAN') || upper.includes('PANCASILA') || upper.includes('UUD')) return 'TWK';
  if (upper.includes('INTELEGENSI') || upper.includes('VERBAL') || upper.includes('NUMERIK')) return 'TIU';
  if (upper.includes('KARAKTERISTIK') || upper.includes('PELAYANAN') || upper.includes('PROFESIONAL')) return 'TKP';
  return 'TWK';
}

function normalizeDifficulty(val?: string): QuestionDifficulty {
  const upper = (val || '').trim().toUpperCase();
  if (upper === 'MUDAH' || upper === 'EASY') return 'MUDAH';
  if (upper === 'SULIT' || upper === 'HARD') return 'SULIT';
  return 'SEDANG';
}

function stripHtml(html: string): string {
  return html
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

/**
 * RFC-4180 compliant CSV parser supporting quoted newlines and auto delimiter (, or ;)
 */
function parseCsvRows(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, '').trim();
  if (!text) return [];

  const firstLine = text.split(/\r?\n/)[0] || '';
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const delimiter = semiCount > commaCount ? ';' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.length > 0));
}

export function parseCsvQuestions(content: string): ParseResult {
  const rows = parseCsvRows(content);
  if (rows.length < 2) {
    return { questions: [], errors: ['File CSV kosong atau hanya berisi header.'] };
  }

  const headers = rows[0].map((h) => h.toLowerCase().trim());
  const idx = (names: string[]) => headers.findIndex((h) => names.includes(h));

  const iCat = idx(['category', 'kategori']);
  const iSub = idx(['subtopic', 'subtopik', 'topik']);
  const iDiff = idx(['difficulty', 'kesulitan', 'tingkat']);
  const iQ = idx(['question_text', 'question', 'soal', 'pertanyaan']);
  const iQImg = idx([
    'question_image',
    'question_images',
    'gambar_pertanyaan',
    'gambar pertanyaan url',
    'gambar_soal',
  ]);
  const iA = idx(['option_a', 'opsi_a', 'a']);
  const iB = idx(['option_b', 'opsi_b', 'b']);
  const iC = idx(['option_c', 'opsi_c', 'c']);
  const iD = idx(['option_d', 'opsi_d', 'd']);
  const iE = idx(['option_e', 'opsi_e', 'e']);
  const iImgA = idx(['option_a_image', 'gambar_a', 'gambar a url']);
  const iImgB = idx(['option_b_image', 'gambar_b', 'gambar b url']);
  const iImgC = idx(['option_c_image', 'gambar_c', 'gambar c url']);
  const iImgD = idx(['option_d_image', 'gambar_d', 'gambar d url']);
  const iImgE = idx(['option_e_image', 'gambar_e', 'gambar e url']);
  const iCorrect = idx(['correct_option', 'kunci_jawaban', 'kunci jawaban', 'kunci', 'jawaban', 'answer']);
  const iScoreA = idx(['score_a', 'poin_a', 'bobot_a']);
  const iScoreB = idx(['score_b', 'poin_b', 'bobot_b']);
  const iScoreC = idx(['score_c', 'poin_c', 'bobot_c']);
  const iScoreD = idx(['score_d', 'poin_d', 'bobot_d']);
  const iScoreE = idx(['score_e', 'poin_e', 'bobot_e']);
  const iExp = idx(['explanation', 'pembahasan', 'penjelasan', 'keterangan']);

  if (iQ === -1 || iA === -1 || iB === -1) {
    return {
      questions: [],
      errors: ['Header CSV wajib memuat minimal kolom: question_text (atau soal/pertanyaan), option_a (atau A), option_b (atau B).'],
    };
  }

  const parsed: ParsedQuestionInput[] = [];
  const errors: string[] = [];

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const qText = row[iQ]?.trim() || '';
    const questionImages = iQImg !== -1 ? extractImages(row[iQImg]) : [];
    if (!qText && questionImages.length === 0) {
      errors.push(`Baris ${r + 1}: teks soal kosong.`);
      continue;
    }

    const category = normalizeCategory(iCat !== -1 ? row[iCat] : 'TWK');
    const difficulty = normalizeDifficulty(iDiff !== -1 ? row[iDiff] : 'SEDANG');
    const explanation = (iExp !== -1 ? row[iExp] : '') || '';
    const rawCorrect = (iCorrect !== -1 ? row[iCorrect] : '').trim().toUpperCase() as OptionKey;
    const scoreCols = [iScoreA, iScoreB, iScoreC, iScoreD, iScoreE];
    const optCols = [iA, iB, iC, iD, iE];
    const imgOptCols = [iImgA, iImgB, iImgC, iImgD, iImgE];

    const hasExplicitTkpScores =
      category === 'TKP' && scoreCols.some((c) => c !== -1 && Boolean(row[c]?.trim()));

    const rawOptions: Array<{ key: OptionKey; text: string; images: QuestionImage[]; explicitScore?: number }> = [];
    for (let k = 0; k < 5; k++) {
      const col = optCols[k];
      const text = col !== -1 ? row[col]?.trim() || '' : '';
      const images = imgOptCols[k] !== -1 ? extractImages(row[imgOptCols[k]]) : [];
      if (!text && images.length === 0) continue;
      const key = OPTION_KEYS[k];
      const sCol = scoreCols[k];
      const explicitScore = sCol !== -1 && row[sCol]?.trim() ? Number(row[sCol]) || 1 : undefined;
      rawOptions.push({ key, text: text || key, images, explicitScore });
    }

    if (rawOptions.length < 2) {
      errors.push(`Baris ${r + 1}: minimal harus memiliki 2 opsi jawaban.`);
      continue;
    }

    const fallbackTkpScores =
      category === 'TKP' && !hasExplicitTkpScores
        ? buildTkpScores(
            rawOptions.length,
            rawCorrect,
            rawOptions.map((o) => o.key)
          )
        : [];

    const options: QuestionOption[] = rawOptions.map((o, idxOpt) => {
      let score = 0;
      if (category === 'TKP') {
        score = hasExplicitTkpScores ? (o.explicitScore ?? 1) : fallbackTkpScores[idxOpt];
      } else {
        score = rawCorrect === o.key ? 5 : 0;
      }
      return {
        key: o.key,
        text: o.text,
        score,
        ...(o.images.length > 0 ? { images: o.images } : {}),
      };
    });

    const hasAnyImage = questionImages.length > 0 || options.some((o) => (o.images?.length ?? 0) > 0);
    const subtopic =
      (iSub !== -1 ? row[iSub]?.trim() : '') ||
      (hasAnyImage && category === 'TIU' ? 'Figural' : 'Umum');

    const correctOption =
      category === 'TKP'
        ? options.reduce((best, cur) => (cur.score > best.score ? cur : best), options[0]).key
        : OPTION_KEYS.includes(rawCorrect)
          ? rawCorrect
          : options[0].key;

    parsed.push({
      category,
      subtopic,
      difficulty,
      questionText: qText || 'Perhatikan gambar berikut!',
      questionImages,
      options,
      correctOption,
      explanation,
      sourceFormat: 'CSV',
    });
  }

  return { questions: parsed, errors };
}

export function parseJsonQuestions(content: string): ParseResult {
  try {
    const raw = JSON.parse(content);
    const list: Record<string, unknown>[] | null = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.questions)
        ? raw.questions
        : Array.isArray(raw?.data_soal)
          ? raw.data_soal
          : null;

    if (!list) {
      return {
        questions: [],
        errors: [
          'Format JSON harus berupa array soal [...], objek { "questions": [...] }, atau format CAT BKN { "assets": {...}, "data_soal": [...] }.',
        ],
      };
    }

    const assetsMap: Record<string, AssetEntry> | undefined =
      raw && !Array.isArray(raw) && raw.assets && typeof raw.assets === 'object'
        ? (raw.assets as Record<string, AssetEntry>)
        : undefined;

    const parsed: ParsedQuestionInput[] = [];
    const errors: string[] = [];

    list.forEach((item: Record<string, unknown>, idx: number) => {
      const questionText = String(
        item.questionText || item.question_text || item.soal || item.pertanyaan || ''
      ).trim();
      const questionImages = extractImages(
        item.questionImages ??
          item.question_images ??
          item.gambar_pertanyaan ??
          item.images ??
          item.gambar,
        assetsMap
      );

      if (!questionText && questionImages.length === 0) {
        errors.push(`Item #${idx + 1}: teks soal kosong.`);
        return;
      }

      const category = normalizeCategory(String(item.category || item.kategori || 'TWK'));
      const difficulty = normalizeDifficulty(String(item.difficulty || item.kesulitan || 'SEDANG'));
      const explanation = String(
        item.explanation || item.pembahasan || item.keterangan || ''
      ).trim();
      const rawCorrect = String(
        item.correctOption || item.correct_option || item.kunci_jawaban || item.kunci || ''
      )
        .trim()
        .toUpperCase() as OptionKey;

      const rawOptList = Array.isArray(item.options)
        ? item.options
        : Array.isArray(item.pilihan)
          ? item.pilihan
          : [];

      const prelimOptions = (rawOptList as Record<string, unknown>[])
        .map((opt, i) => {
          const key = String(opt.key || opt.huruf || OPTION_KEYS[i] || 'A')
            .trim()
            .toUpperCase() as OptionKey;
          const text = String(opt.text || opt.teks || opt.label || '').trim();
          const images = extractImages(
            opt.images ?? opt.gambar ?? opt.image,
            assetsMap
          );
          const explicitScore =
            typeof opt.score === 'number'
              ? opt.score
              : typeof opt.bobot === 'number'
                ? opt.bobot
                : undefined;
          return { key, text, images, explicitScore };
        })
        .filter((o) => o.text.length > 0 || o.images.length > 0);

      if (prelimOptions.length < 2) {
        errors.push(`Item #${idx + 1}: opsi jawaban kurang dari 2.`);
        return;
      }

      const hasExplicitScores = prelimOptions.some((o) => typeof o.explicitScore === 'number');
      const fallbackTkpScores =
        category === 'TKP' && !hasExplicitScores
          ? buildTkpScores(
              prelimOptions.length,
              rawCorrect,
              prelimOptions.map((o) => o.key)
            )
          : [];

      const options: QuestionOption[] = prelimOptions.map((o, i) => {
        const score =
          typeof o.explicitScore === 'number'
            ? o.explicitScore
            : category === 'TKP'
              ? fallbackTkpScores[i]
              : rawCorrect === o.key
                ? 5
                : 0;
        return {
          key: o.key,
          text: o.text || o.key,
          score,
          ...(o.images.length > 0 ? { images: o.images } : {}),
        };
      });

      const hasAnyImage =
        questionImages.length > 0 || options.some((o) => (o.images?.length ?? 0) > 0);
      const subtopic = String(
        item.subtopic || item.subtopik || (hasAnyImage && category === 'TIU' ? 'Figural' : 'Umum')
      ).trim();

      const correctOption =
        category === 'TKP'
          ? options.reduce((b, c) => (c.score > b.score ? c : b), options[0]).key
          : OPTION_KEYS.includes(rawCorrect)
            ? rawCorrect
            : options.find((o) => o.score > 0)?.key || options[0].key;

      parsed.push({
        category,
        subtopic,
        difficulty,
        questionText: questionText || 'Perhatikan gambar berikut!',
        questionImages,
        options,
        correctOption,
        explanation,
        sourceFormat: 'JSON',
      });
    });

    return { questions: parsed, errors };
  } catch (err) {
    return {
      questions: [],
      errors: [`JSON tidak valid: ${err instanceof Error ? err.message : 'kesalahan sintaks'}`],
    };
  }
}

/**
 * Moodle XML Format Parser (<quiz><question type="multichoice">...)
 * Mendukung fraction="100" untuk TWK/TIU serta fraction="100/80/60/40/20" untuk TKP!
 */
export function parseMoodleXmlQuestions(
  content: string,
  defaultCategory: QuestionCategory = 'TWK'
): ParseResult {
  const parsed: ParsedQuestionInput[] = [];
  const errors: string[] = [];

  const questionBlocks = content.match(/<question\b[^>]*type=["']multichoice["'][^>]*>[\s\S]*?<\/question>/gi) || [];
  if (questionBlocks.length === 0) {
    return {
      questions: [],
      errors: ['Tidak ditemukan elemen <question type="multichoice"> pada file Moodle XML.'],
    };
  }

  questionBlocks.forEach((block, index) => {
    const qTextMatch = block.match(/<questiontext[^>]*>[\s\S]*?<text>([\s\S]*?)<\/text>[\s\S]*?<\/questiontext>/i);
    const questionText = qTextMatch ? stripHtml(qTextMatch[1]) : '';
    if (!questionText) {
      errors.push(`Soal XML #${index + 1}: <questiontext> kosong.`);
      return;
    }

    const feedbackMatch = block.match(/<generalfeedback[^>]*>[\s\S]*?<text>([\s\S]*?)<\/text>[\s\S]*?<\/generalfeedback>/i);
    const explanation = feedbackMatch ? stripHtml(feedbackMatch[1]) : '';

    const tagsMatches = Array.from(block.matchAll(/<tag>\s*<text>([\s\S]*?)<\/text>\s*<\/tag>/gi)).map((m) =>
      stripHtml(m[1])
    );

    let category: QuestionCategory = defaultCategory;
    let subtopic = 'Umum';
    for (const tag of tagsMatches) {
      const upper = tag.toUpperCase();
      if (upper === 'TWK' || upper === 'TIU' || upper === 'TKP') {
        category = upper;
      } else if (tag.length > 0) {
        subtopic = tag;
      }
    }

    const answerMatches = Array.from(block.matchAll(/<answer\b[^>]*fraction=["']([^"']+)["'][^>]*>[\s\S]*?<text>([\s\S]*?)<\/text>[\s\S]*?<\/answer>/gi));
    if (answerMatches.length < 2) {
      errors.push(`Soal XML #${index + 1}: kurang dari 2 elemen <answer>.`);
      return;
    }

    const fractions = answerMatches.map((m) => parseFloat(m[1]) || 0);
    const hasGradedFractions = fractions.filter((f) => f > 0 && f < 100).length >= 2;
    if (hasGradedFractions) {
      category = 'TKP';
    }

    const options: QuestionOption[] = answerMatches.slice(0, 5).map((m, i) => {
      const fraction = parseFloat(m[1]) || 0;
      const text = stripHtml(m[2]);
      const key = OPTION_KEYS[i];
      let score = 0;
      if (category === 'TKP') {
        if (fraction >= 90) score = 5;
        else if (fraction >= 70) score = 4;
        else if (fraction >= 50) score = 3;
        else if (fraction >= 30) score = 2;
        else score = 1;
      } else {
        score = fraction >= 99 ? 5 : 0;
      }
      return { key, text, score };
    });

    const bestOpt = options.reduce((b, c) => (c.score > b.score ? c : b), options[0]);

    parsed.push({
      category,
      subtopic,
      difficulty: 'SEDANG',
      questionText,
      options,
      correctOption: bestOpt.key,
      explanation,
      sourceFormat: 'MOODLE_XML',
    });
  });

  return { questions: parsed, errors };
}

/**
 * Moodle Aiken Format Parser
 * Format standar:
 * Pertanyaan soal...
 * A. Opsi A
 * B. Opsi B
 * C. Opsi C
 * D. Opsi D
 * E. Opsi E
 * ANSWER: B
 * (Opsional tambahan: CATEGORY: TWK, SUBTOPIC: Pancasila, EXPLANATION: ...)
 */
export function parseAikenQuestions(
  content: string,
  defaultCategory: QuestionCategory = 'TWK'
): ParseResult {
  const blocks = content
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const parsed: ParsedQuestionInput[] = [];
  const errors: string[] = [];

  blocks.forEach((block, idx) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const questionLines: string[] = [];
    const options: QuestionOption[] = [];
    let answerKey: OptionKey | null = null;
    let category: QuestionCategory = defaultCategory;
    let subtopic = 'Umum';
    let explanation = '';

    for (const line of lines) {
      const optMatch = line.match(/^([A-E])[.)]\s+(.+)$/);
      const ansMatch = line.match(/^ANSWER:\s*([A-E])$/i);
      const catMatch = line.match(/^CATEGORY:\s*(.+)$/i);
      const subMatch = line.match(/^SUBTOPIC:\s*(.+)$/i);
      const expMatch = line.match(/^EXPLANATION:\s*(.+)$/i);

      if (ansMatch) {
        answerKey = ansMatch[1].toUpperCase() as OptionKey;
      } else if (catMatch) {
        category = normalizeCategory(catMatch[1]);
      } else if (subMatch) {
        subtopic = subMatch[1].trim();
      } else if (expMatch) {
        explanation = expMatch[1].trim();
      } else if (optMatch) {
        options.push({
          key: optMatch[1] as OptionKey,
          text: optMatch[2].trim(),
          score: 0,
        });
      } else if (options.length === 0) {
        questionLines.push(line);
      }
    }

    if (questionLines.length === 0 || options.length < 2 || !answerKey) {
      errors.push(`Blok Aiken #${idx + 1}: pastikan terdapat pertanyaan, minimal 2 opsi (A., B., ...), dan baris "ANSWER: X".`);
      return;
    }

    const scoredOptions = options.map((opt, i) => ({
      ...opt,
      score:
        category === 'TKP'
          ? opt.key === answerKey
            ? 5
            : Math.max(1, 4 - i)
          : opt.key === answerKey
            ? 5
            : 0,
    }));

    parsed.push({
      category,
      subtopic,
      difficulty: 'SEDANG',
      questionText: questionLines.join(' '),
      options: scoredOptions,
      correctOption: answerKey,
      explanation,
      sourceFormat: 'AIKEN',
    });
  });

  return { questions: parsed, errors };
}

/**
 * Moodle GIFT Format Parser
 * Contoh:
 * ::TWK-01:: Siapa perumus dasar negara... {
 *   =Ir. Soekarno #Tepat, disampaikan pada 1 Juni 1945.
 *   ~Moh. Hatta
 *   ~Soepomo
 *   ~Moh. Yamin
 *   ~Ki Hajar Dewantara
 * }
 * Juga mendukung bobot TKP: ~%80%Opsi 4 poin, ~%60%Opsi 3 poin, dst.
 */
export function parseGiftQuestions(
  content: string,
  defaultCategory: QuestionCategory = 'TWK'
): ParseResult {
  const cleaned = content
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => !l.trim().startsWith('//'))
    .join('\n');

  const blocks = cleaned
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter((b) => b.includes('{') && b.includes('}'));

  const parsed: ParsedQuestionInput[] = [];
  const errors: string[] = [];

  blocks.forEach((block, idx) => {
    const braceStart = block.indexOf('{');
    const braceEnd = block.lastIndexOf('}');
    if (braceStart === -1 || braceEnd <= braceStart) {
      errors.push(`Blok GIFT #${idx + 1}: kurung kurawal { ... } tidak valid.`);
      return;
    }

    let stem = block.slice(0, braceStart).trim();
    let category: QuestionCategory = defaultCategory;
    let subtopic = 'Umum';

    const titleMatch = stem.match(/^::([^:]+)::\s*/);
    if (titleMatch) {
      const titleTag = titleMatch[1].trim();
      if (titleTag.toUpperCase().includes('TWK')) category = 'TWK';
      else if (titleTag.toUpperCase().includes('TIU')) category = 'TIU';
      else if (titleTag.toUpperCase().includes('TKP')) category = 'TKP';
      subtopic = titleTag;
      stem = stem.slice(titleMatch[0].length).trim();
    }

    const answerBody = block.slice(braceStart + 1, braceEnd).trim();
    const rawChoices = answerBody
      .split(/\n/)
      .map((l) => l.trim())
      .filter((l) => l.startsWith('=') || l.startsWith('~'));

    if (rawChoices.length < 2) {
      errors.push(`Blok GIFT #${idx + 1}: minimal 2 pilihan diawali "=" atau "~".`);
      return;
    }

    let explanation = '';
    const hasWeights = rawChoices.some((c) => /%\d+%/.test(c));
    if (hasWeights) category = 'TKP';

    const options: QuestionOption[] = rawChoices.slice(0, 5).map((line, i) => {
      const isCorrect = line.startsWith('=');
      let body = line.slice(1).trim();

      let weightPct = isCorrect ? 100 : 0;
      const pctMatch = body.match(/^%(-?\d+(?:\.\d+)?)%/);
      if (pctMatch) {
        weightPct = parseFloat(pctMatch[1]);
        body = body.slice(pctMatch[0].length).trim();
      }

      const hashIdx = body.indexOf('#');
      if (hashIdx !== -1) {
        const fb = body.slice(hashIdx + 1).trim();
        if (isCorrect && fb) explanation = fb;
        body = body.slice(0, hashIdx).trim();
      }

      let score = 0;
      if (category === 'TKP') {
        if (weightPct >= 90) score = 5;
        else if (weightPct >= 70) score = 4;
        else if (weightPct >= 50) score = 3;
        else if (weightPct >= 30) score = 2;
        else score = 1;
      } else {
        score = isCorrect ? 5 : 0;
      }

      return {
        key: OPTION_KEYS[i],
        text: body,
        score,
      };
    });

    const bestOpt = options.reduce((b, c) => (c.score > b.score ? c : b), options[0]);

    parsed.push({
      category,
      subtopic,
      difficulty: 'SEDANG',
      questionText: stem,
      options,
      correctOption: bestOpt.key,
      explanation,
      sourceFormat: 'GIFT',
    });
  });

  return { questions: parsed, errors };
}

export function parseQuestionsByFormat(
  format: ImportFormat,
  content: string,
  defaultCategory: QuestionCategory = 'TWK'
): ParseResult {
  switch (format) {
    case 'CSV':
      return parseCsvQuestions(content);
    case 'JSON':
      return parseJsonQuestions(content);
    case 'MOODLE_XML':
      return parseMoodleXmlQuestions(content, defaultCategory);
    case 'AIKEN':
      return parseAikenQuestions(content, defaultCategory);
    case 'GIFT':
      return parseGiftQuestions(content, defaultCategory);
    default:
      return { questions: [], errors: ['Format impor tidak dikenali.'] };
  }
}

export const SAMPLE_TEMPLATES: Record<ImportFormat, { filename: string; mime: string; content: string }> = {
  CSV: {
    filename: 'template-soal-skd.csv',
    mime: 'text/csv',
    content: `category,subtopic,difficulty,question_text,option_a,option_b,option_c,option_d,option_e,correct_option,score_a,score_b,score_c,score_d,score_e,explanation
TWK,Pilar Negara,SEDANG,"Pasal berapa dalam UUD NRI Tahun 1945 yang mengatur bahwa kedaulatan berada di tangan rakyat dan dilaksanakan menurut Undang-Undang Dasar?","Pasal 1 ayat (1)","Pasal 1 ayat (2)","Pasal 1 ayat (3)","Pasal 2 ayat (1)","Pasal 3 ayat (1)",B,0,5,0,0,0,"Pasal 1 ayat (2) UUD NRI Tahun 1945 pasca-amandemen menegaskan kedaulatan berada di tangan rakyat dan dilaksanakan menurut UUD."
TKP,Pelayanan Publik,SEDANG,"Saat antrean loket pelayanan sedang padat, seorang lansia tampak kebingungan mengisi formulir digital. Sikap Anda adalah...","Meminta lansia tersebut membaca papan petunjuk","Menghampiri dan membantunya mengisi formulir dengan ramah tanpa mengganggu alur antrean prioritas","Menyuruh petugas keamanan membantunya","Melanjutkan pelayanan loket karena bukan tugas utama","Menyarankan agar datang kembali bersama keluarganya",B,2,5,3,1,4,"Pelayanan publik prima mengutamakan empati, responsivitas, dan aksesibilitas bagi kelompok rentan seperti lansia."`,
  },
  JSON: {
    filename: 'template-soal-skd.json',
    mime: 'application/json',
    content: JSON.stringify(
      [
        {
          category: 'TIU',
          subtopic: 'Deret Angka',
          difficulty: 'SEDANG',
          questionText: 'Tentukan angka selanjutnya dari deret berikut: 3, 7, 15, 31, 63, ...',
          options: [
            { key: 'A', text: '125', score: 0 },
            { key: 'B', text: '127', score: 5 },
            { key: 'C', text: '129', score: 0 },
            { key: 'D', text: '131', score: 0 },
            { key: 'E', text: '135', score: 0 },
          ],
          correctOption: 'B',
          explanation: 'Pola deret adalah (n × 2) + 1. Maka (63 × 2) + 1 = 127.',
        },
      ],
      null,
      2
    ),
  },
  MOODLE_XML: {
    filename: 'template-moodle-skd.xml',
    mime: 'application/xml',
    content: `<?xml version="1.0" encoding="UTF-8"?>
<quiz>
  <question type="multichoice">
    <name><text>TWK - Integritas ASN</text></name>
    <questiontext format="html">
      <text><![CDATA[<p>Core values ASN yang ditetapkan secara nasional oleh Presiden Republik Indonesia adalah...</p>]]></text>
    </questiontext>
    <generalfeedback format="html">
      <text><![CDATA[<p>BerAKHLAK merupakan akronim dari Berorientasi Pelayanan, Akuntabel, Kompeten, Harmonis, Loyal, Adaptif, dan Kolaboratif.</p>]]></text>
    </generalfeedback>
    <answer fraction="100"><text>BerAKHLAK</text></answer>
    <answer fraction="0"><text>ANEKA</text></answer>
    <answer fraction="0"><text>SATRIA</text></answer>
    <answer fraction="0"><text>PRIMA</text></answer>
    <answer fraction="0"><text>PASTI</text></answer>
    <tags>
      <tag><text>TWK</text></tag>
      <tag><text>Integritas</text></tag>
    </tags>
  </question>
</quiz>`,
  },
  AIKEN: {
    filename: 'template-aiken-skd.txt',
    mime: 'text/plain',
    content: `CATEGORY: TIU
SUBTOPIC: Analogi Verbal
Sinonim yang paling tepat untuk kata "AKREDITASI" adalah...
A. Pengakuan resmi
B. Pemotongan anggaran
C. Penolakan dokumen
D. Pembatalan kontrak
E. Pengalihan tugas
ANSWER: A
EXPLANATION: Menurut KBBI, akreditasi berarti pengakuan terhadap lembaga pendidikan atau institusi yang diberikan oleh badan berwenang.

CATEGORY: TWK
SUBTOPIC: Sejarah Nasional
Peristiwa Rengasdengklok pada 16 Agustus 1945 bertujuan untuk...
A. Menyusun naskah UUD 1945
B. Menjauhkan Soekarno dan Hatta dari pengaruh Jepang agar segera memproklamasikan kemerdekaan
C. Membentuk Tentara Keamanan Rakyat
D. Menyerahkan kekuasaan dari Sekutu ke Indonesia
E. Merumuskan Piagam Jakarta
ANSWER: B
EXPLANATION: Golongan muda mengamankan Soekarno-Hatta ke Rengasdengklok agar proklamasi dilakukan tanpa campur tangan PPKI bentukan Jepang.`,
  },
  GIFT: {
    filename: 'template-gift-skd.gift',
    mime: 'text/plain',
    content: `// Contoh Format Moodle GIFT untuk PustakaSKD (mendukung bobot TKP dengan %80%, %60%, dst.)

::TWK - Bela Negara:: Pasal 27 ayat (3) UUD NRI Tahun 1945 menyatakan bahwa setiap warga negara berhak dan wajib ikut serta dalam upaya... {
  =Pembelaan negara #Pasal 27 ayat (3) mengatur hak dan kewajiban warga negara dalam upaya pembelaan negara.
  ~Pertahanan laut
  ~Pemilihan umum
  ~Pendidikan dasar
  ~Pembangunan ekonomi
}

::TKP - Profesionalisme:: Atasan meminta laporan mendadak 30 menit sebelum jam pulang kerja, sementara Anda sudah memiliki agenda pribadi. Tindakan Anda? {
  =%100%Menyelesaikan laporan dengan teliti terlebih dahulu dan mengabari pihak agenda pribadi bahwa Anda sedikit terlambat #Menunjukkan profesionalisme, tanggung jawab, dan komunikasi asertif.
  ~%80%Mengerjakan bagian terpenting laporan dan melanjutkannya di rumah
  ~%60%Meminta rekan kerja membantu menyelesaikan sebagian laporan
  ~%40%Meminta izin menunda laporan hingga besok pagi
  ~%20%Menolak karena sudah mendekati jam pulang
}`,
  },
};
