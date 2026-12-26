import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export type QuestionCategory = 'TWK' | 'TIU' | 'TKP';
export type QuestionDifficulty = 'MUDAH' | 'SEDANG' | 'SULIT';
export type QuestionUsageScope = 'TRYOUT' | 'LATIHAN' | 'SEMUA';
export type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

export interface QuestionImage {
  url: string; // Mendukung data:image/...;base64,... atau URL gambar eksternal/lokal
  alt?: string;
}

export interface QuestionOption {
  key: OptionKey;
  text: string;
  score: number; // TWK/TIU: 5 for correct, 0 for wrong. TKP: 1..5
  images?: QuestionImage[];
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').$type<'USER' | 'ADMIN'>().notNull().default('USER'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const practicePackages = pgTable('practice_packages', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  type: text('type').$type<'TRYOUT_SKD' | 'LATIHAN'>().notNull().default('LATIHAN'),
  category: text('category').$type<'CAMPURAN' | QuestionCategory>().notNull().default('CAMPURAN'),
  subtopic: text('subtopic'),
  questionCount: integer('question_count').notNull().default(20),
  durationMinutes: integer('duration_minutes').notNull().default(20),
  shuffleQuestions: boolean('shuffle_questions').notNull().default(true),
  showInstantExplanation: boolean('show_instant_explanation').notNull().default(false),
  passingScore: integer('passing_score'),
  isActive: boolean('is_active').notNull().default(true),
  createdById: integer('created_by_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const questions = pgTable('questions', {
  id: serial('id').primaryKey(),
  category: text('category').$type<QuestionCategory>().notNull(),
  subtopic: text('subtopic').notNull().default('Umum'),
  difficulty: text('difficulty').$type<QuestionDifficulty>().notNull().default('SEDANG'),
  usageScope: text('usage_scope').$type<QuestionUsageScope>().notNull().default('SEMUA'),
  packageId: integer('package_id').references(() => practicePackages.id, { onDelete: 'set null' }),
  questionText: text('question_text').notNull(),
  questionImages: jsonb('question_images').$type<QuestionImage[]>().notNull().default([]),
  options: jsonb('options').$type<QuestionOption[]>().notNull(),
  correctOption: text('correct_option').$type<OptionKey | null>(),
  explanation: text('explanation').notNull().default(''),
  sourceFormat: text('source_format').notNull().default('MANUAL'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const examAttempts = pgTable('exam_attempts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  packageId: integer('package_id').references(() => practicePackages.id, { onDelete: 'set null' }),
  mode: text('mode').$type<'TRYOUT_SKD' | 'LATIHAN'>().notNull(),
  title: text('title').notNull(),
  status: text('status').$type<'IN_PROGRESS' | 'COMPLETED'>().notNull().default('IN_PROGRESS'),
  durationSeconds: integer('duration_seconds').notNull(),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  finishedAt: timestamp('finished_at'),
  questionIds: jsonb('question_ids').$type<number[]>().notNull().default([]),
  answers: jsonb('answers').$type<Record<string, OptionKey>>().notNull().default({}),
  flaggedIds: jsonb('flagged_ids').$type<number[]>().notNull().default([]),
  scoreTwk: integer('score_twk').notNull().default(0),
  scoreTiu: integer('score_tiu').notNull().default(0),
  scoreTkp: integer('score_tkp').notNull().default(0),
  totalScore: integer('total_score').notNull().default(0),
  isPassed: boolean('is_passed').notNull().default(false),
});

export const materials = pgTable('materials', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').$type<QuestionCategory>().notNull(),
  subtopic: text('subtopic').notNull().default('Umum'),
  summary: text('summary').notNull().default(''),
  content: text('content').notNull(),
  readMinutes: integer('read_minutes').notNull().default(8),
  orderIndex: integer('order_index').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const materialProgress = pgTable(
  'material_progress',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    materialId: integer('material_id')
      .notNull()
      .references(() => materials.id, { onDelete: 'cascade' }),
    completedAt: timestamp('completed_at').defaultNow().notNull(),
  },
  (table) => ({
    userMaterialUnique: uniqueIndex('user_material_unique_idx').on(table.userId, table.materialId),
  })
);
