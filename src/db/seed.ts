import { db, pool } from './index';
import { users, questions, practicePackages, materials } from './schema';
import { SEED_QUESTIONS } from './seed-questions';
import { SEED_MATERIALS } from './seed-materials';
import bcrypt from 'bcryptjs';
import { count, eq } from 'drizzle-orm';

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

  // 2. Seed 110 Questions (30 TWK, 35 TIU, 45 TKP) if empty
  const [{ value: questionCount }] = await db.select({ value: count() }).from(questions);
  if (questionCount === 0) {
    await db.insert(questions).values(
      SEED_QUESTIONS.map((q) => ({
        category: q.category,
        subtopic: q.subtopic,
        difficulty: q.difficulty,
        questionText: q.questionText,
        options: q.options,
        correctOption: q.correctOption,
        explanation: q.explanation,
        sourceFormat: 'SEED',
      }))
    );
    console.log(`[Seed] ${SEED_QUESTIONS.length} soal SKD (30 TWK, 35 TIU, 45 TKP) berhasil dimasukkan.`);
  } else {
    console.log(`[Seed] Bank soal sudah terisi (${questionCount} soal), melewati seed soal.`);
  }

  // 3. Seed Custom Practice Packages if empty
  const [{ value: pkgCount }] = await db.select({ value: count() }).from(practicePackages);
  if (pkgCount === 0) {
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

  // 4. Seed Materials if empty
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
