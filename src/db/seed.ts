import { db, pool } from './index';
import { users, questions, practicePackages, materials } from './schema';
import { SEED_QUESTIONS } from './seed-questions';
import { SEED_MATERIALS } from './seed-materials';
import bcrypt from 'bcryptjs';
import { and, count, eq, inArray, isNull } from 'drizzle-orm';

async function seed() {
  console.log('[Seed] Memulai inisialisasi database PustakaSKD...');

  // 1. Seed Default Users (Admin & Peserta)
  const adminEmail = 'admin@pustakaskd.local';
  const userEmail = 'peserta@pustakaskd.local';

  let [adminUser] = await db.select().from(users).where(eq(users.email, adminEmail)).limit(1);
  if (!adminUser) {
    const adminHash = await bcrypt.hash('admin123', 10);
    [adminUser] = await db
      .insert(users)
      .values({
        name: 'Administrator SKD',
        email: adminEmail,
        passwordHash: adminHash,
        role: 'ADMIN',
      })
      .returning();
    console.log('[Seed] Akun Admin dibuat: admin@pustakaskd.local / admin123');
  }

  const [existingParticipant] = await db.select().from(users).where(eq(users.email, userEmail)).limit(1);
  if (!existingParticipant) {
    const userHash = await bcrypt.hash('peserta123', 10);
    await db.insert(users).values({
      name: 'Peserta CPNS',
      email: userEmail,
      passwordHash: userHash,
      role: 'USER',
    });
    console.log('[Seed] Akun Peserta dibuat: peserta@pustakaskd.local / peserta123');
  }

  // 2. Ensure default Tryout SKD Paket 1 exists (idempotent for upgrades too!)
  let [tryoutPkg1] = await db
    .select()
    .from(practicePackages)
    .where(eq(practicePackages.type, 'TRYOUT_SKD'))
    .limit(1);

  if (!tryoutPkg1) {
    [tryoutPkg1] = await db
      .insert(practicePackages)
      .values({
        title: 'Tryout SKD Paket 1 — Simulasi Standar BKN',
        description:
          'Paket simulasi penuh pertama berisi 110 soal SKD (30 TWK, 35 TIU, 45 TKP) dengan durasi 100 menit sesuai aturan resmi CAT BKN.',
        type: 'TRYOUT_SKD',
        category: 'CAMPURAN',
        subtopic: null,
        questionCount: 110,
        durationMinutes: 100,
        shuffleQuestions: true,
        showInstantExplanation: false,
        passingScore: 311,
        isActive: true,
        createdById: adminUser.id,
      })
      .returning();
    console.log('[Seed] Paket Tryout SKD Paket 1 dibuat.');
  }

  // 3. Seed 110 Questions (30 TWK, 35 TIU, 45 TKP) linked to Tryout Paket 1 if empty
  const [{ value: questionCount }] = await db.select({ value: count() }).from(questions);
  if (questionCount === 0) {
    await db.insert(questions).values(
      SEED_QUESTIONS.map((q) => ({
        category: q.category,
        subtopic: q.subtopic,
        difficulty: q.difficulty,
        usageScope: 'SEMUA' as const,
        packageId: tryoutPkg1.id,
        questionText: q.questionText,
        options: q.options,
        correctOption: q.correctOption,
        explanation: q.explanation,
        sourceFormat: 'SEED',
      }))
    );
    console.log(`[Seed] ${SEED_QUESTIONS.length} soal SKD dimasukkan ke Tryout SKD Paket 1.`);
  } else {
    // Migration helper for existing databases: attach unlinked TRYOUT/SEMUA questions to Paket 1 if Paket 1 has 0 questions
    const [{ value: pkg1QCount }] = await db
      .select({ value: count() })
      .from(questions)
      .where(eq(questions.packageId, tryoutPkg1.id));

    if (pkg1QCount === 0) {
      await db
        .update(questions)
        .set({ packageId: tryoutPkg1.id })
        .where(and(isNull(questions.packageId), inArray(questions.usageScope, ['TRYOUT', 'SEMUA'])));
      console.log('[Seed] Soal Tryout eksisting ditautkan otomatis ke Tryout SKD Paket 1.');
    }
  }

  // 4. Seed Custom Practice Packages (LATIHAN) if none exist
  const [{ value: latihanPkgCount }] = await db
    .select({ value: count() })
    .from(practicePackages)
    .where(eq(practicePackages.type, 'LATIHAN'));

  if (latihanPkgCount === 0) {
    await db.insert(practicePackages).values([
      {
        title: 'Drill Cepat TIU Numerik & Logika',
        description: 'Latihan terfokus 15 soal TIU untuk melatih kecepatan berhitung, deret, dan silogisme di bawah tekanan waktu.',
        type: 'LATIHAN',
        category: 'TIU',
        subtopic: null,
        questionCount: 15,
        durationMinutes: 15,
        shuffleQuestions: true,
        showInstantExplanation: true,
        passingScore: 55,
        isActive: true,
        createdById: adminUser.id,
      },
      {
        title: 'Pemantapan TWK Pilar Negara & Integritas',
        description: '20 soal TWK mencakup UUD 1945, Pancasila, Bela Negara, BerAKHLAK, dan Bahasa Negara dengan pembahasan langsung.',
        type: 'LATIHAN',
        category: 'TWK',
        subtopic: null,
        questionCount: 20,
        durationMinutes: 20,
        shuffleQuestions: true,
        showInstantExplanation: true,
        passingScore: 65,
        isActive: true,
        createdById: adminUser.id,
      },
      {
        title: 'Simulasi TKP Poin 5: Pelayanan & Anti-Radikalisme',
        description: 'Latihan 25 soal TKP berbasis studi kasus instansi pemerintahan untuk membiasakan pemilihan opsi bernilai 5.',
        type: 'LATIHAN',
        category: 'TKP',
        subtopic: null,
        questionCount: 25,
        durationMinutes: 25,
        shuffleQuestions: true,
        showInstantExplanation: false,
        passingScore: 95,
        isActive: true,
        createdById: adminUser.id,
      },
      {
        title: 'Mini Tryout SKD Campuran (30 Soal)',
        description: 'Simulasi ringkas gabungan TWK, TIU, dan TKP selama 30 menit untuk pemanasan harian sebelum Tryout SKD 110.',
        type: 'LATIHAN',
        category: 'CAMPURAN',
        subtopic: null,
        questionCount: 30,
        durationMinutes: 30,
        shuffleQuestions: true,
        showInstantExplanation: false,
        passingScore: 100,
        isActive: true,
        createdById: adminUser.id,
      },
    ]);
    console.log('[Seed] 4 paket Latihan Soal Kustom berhasil dibuat.');
  }

  // 5. Seed Materials if empty
  const [{ value: matCount }] = await db.select({ value: count() }).from(materials);
  if (matCount === 0) {
    await db.insert(materials).values(
      SEED_MATERIALS.map((m) => ({
        slug: m.slug,
        title: m.title,
        category: m.category,
        subtopic: m.subtopic,
        summary: m.summary,
        content: m.content,
        readMinutes: m.readMinutes,
        orderIndex: m.orderIndex,
        isPublished: true,
      }))
    );
    console.log(`[Seed] ${SEED_MATERIALS.length} modul Materi Belajar berhasil dibuat.`);
  }

  console.log('[Seed] Selesai!');
}

seed()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[Seed] Error:', err);
    await pool.end();
    process.exit(1);
  });
