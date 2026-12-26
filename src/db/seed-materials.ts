import type { QuestionCategory } from './schema';

export interface SeedMaterial {
  slug: string;
  title: string;
  category: QuestionCategory;
  subtopic: string;
  summary: string;
  readMinutes: number;
  orderIndex: number;
  content: string;
}

export const SEED_MATERIALS: SeedMaterial[] = [
  {
    slug: 'twk-pilar-negara-pancasila-uud-1945',
    title: 'Pilar Negara: Pancasila, UUD NRI 1945, NKRI & Bhinneka Tunggal Ika',
    category: 'TWK',
    subtopic: 'Pilar Negara',
    summary: 'Ringkasan pasal-pasal krusial UUD 1945 pasca-amandemen, hierarki perundang-undangan, serta pengamalan 45 butir Pancasila yang paling sering muncul di SKD.',
    readMinutes: 10,
    orderIndex: 1,
    content: `## 1. Kedudukan Pancasila
Pancasila berkedudukan sebagai **Dasar Negara** (tercantum dalam Pembukaan UUD NRI 1945 alinea IV) sekaligus **Ideologi Terbuka**. Dimensi Pancasila sebagai ideologi terbuka meliputi:
- **Dimensi Idealistis**: nilai dasar (Ketuhanan, Kemanusiaan, Persatuan, Kerakyatan, Keadilan).
- **Dimensi Normatif**: dijabarkan dalam konstitusi dan peraturan perundang-undangan.
- **Dimensi Realistis**: mampu mencerminkan realitas kehidupan masyarakat Indonesia.

## 2. Pasal-Pasal Kunci UUD NRI 1945
Beberapa pasal yang wajib dikuasai untuk soal TWK:
- **Pasal 1 ayat (1)**: Negara Indonesia ialah Negara Kesatuan yang berbentuk Republik.
- **Pasal 1 ayat (2)**: Kedaulatan berada di tangan rakyat dan dilaksanakan menurut UUD.
- **Pasal 1 ayat (3)**: Negara Indonesia adalah negara hukum.
- **Pasal 24A & 24C**: Mahkamah Agung menguji peraturan di bawah UU terhadap UU; Mahkamah Konstitusi menguji UU terhadap UUD.
- **Pasal 27 ayat (3)**: Setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara.
- **Pasal 30 ayat (2)**: Sistem pertahanan dan keamanan rakyat semesta (Sishankamrata).
- **Pasal 37 ayat (5)**: Khusus mengenai bentuk Negara Kesatuan Republik Indonesia tidak dapat dilakukan perubahan.

## 3. Hierarki Peraturan Perundang-Undangan (UU No. 12 Tahun 2011)
1. UUD NRI Tahun 1945
2. Ketetapan MPR
3. Undang-Undang / Perppu
4. Peraturan Pemerintah (PP)
5. Peraturan Presiden (Perpres)
6. Peraturan Daerah Provinsi
7. Peraturan Daerah Kabupaten/Kota`,
  },
  {
    slug: 'twk-integritas-bela-negara-bahasa-negara',
    title: 'Integritas ASN BerAKHLAK, Bela Negara & Kaidah EYD V',
    category: 'TWK',
    subtopic: 'Integritas & Bahasa Negara',
    summary: 'Panduan praktis membedakan soal penalaran Integritas, Nasionalisme, Bela Negara, serta jebakan umum Bahasa Indonesia (kalimat efektif & kata baku).',
    readMinutes: 8,
    orderIndex: 2,
    content: `## 1. Core Values ASN: BerAKHLAK
- **Berorientasi Pelayanan**: memahami dan memenuhi kebutuhan masyarakat dengan ramah, cekatan, solutif.
- **Akuntabel**: jujur, bertanggung jawab, cermat, disiplin, tidak menyalahgunakan kewenangan.
- **Kompeten**: terus meningkatkan kapabilitas diri dan membantu orang lain belajar.
- **Harmonis**: menghargai setiap orang apa pun latar belakangnya.
- **Loyal**: memegang teguh ideologi Pancasila, UUD 1945, setia kepada NKRI.
- **Adaptif**: cepat menyesuaikan diri menghadapi perubahan dan berinovasi.
- **Kolaboratif**: terbuka bekerja sama untuk menghasilkan nilai tambah.

## 2. Lima Nilai Dasar Bela Negara
1. Cinta Tanah Air
2. Sadar Berbangsa dan Bernegara
3. Setia pada Pancasila sebagai Ideologi Negara
4. Rela Berkorban untuk Bangsa dan Negara
5. Memiliki Kemampuan Awal Bela Negara

## 3. Jebakan Umum Bahasa Indonesia (EYD V)
- **Kalimat Efektif**: hindari kata depan (*bagi, untuk, kepada, di*) di awal kalimat sebelum subjek.
- **Kata Baku Populer**: *analisis* (bukan analisa), *apotek* (bukan apotik), *risiko* (bukan resiko), *praktik* (bukan praktek), *sistem* (bukan sistim), *izin* (bukan ijin).
- **Gabungan Kata**: *bertanggung jawab*, *kerja sama*, *tanda tangan* ditulis terpisah jika tidak mendapat imbuhan gabungan (konfiks).`,
  },
  {
    slug: 'tiu-strategi-silogisme-dan-analitis',
    title: 'TIU Verbal: Hukum Silogisme & Teknik Cepat Penalaran Analitis',
    category: 'TIU',
    subtopic: 'Verbal & Silogisme',
    summary: 'Kuasai Modus Ponens, Modus Tollens, Ekuivalensi Implikasi, dan pemetaan urutan pada soal penalaran analitis di bawah 45 detik per soal.',
    readMinutes: 9,
    orderIndex: 3,
    content: `## 1. Kaidah Penarikan Kesimpulan (Silogisme)
- **Modus Ponens**: Jika P → Q, dan P benar, maka **Q benar**.
- **Modus Tollens**: Jika P → Q, dan ~Q (Q salah), maka **~P (P salah)**.
- **Silogisme Hipotetis**: Jika P → Q dan Q → R, maka **P → R**.
- **Aturan Kuantor**:
  - *Semua* + *Sebagian* → kesimpulan pasti **Sebagian**.
  - *Semua* + *Tidak ada* → kesimpulan pasti **Tidak ada**.
  - Jangan pernah menarik kesimpulan yang memperluas cakupan di luar premis.

## 2. Strategi Soal Analitis (Urutan & Meja Bundar)
1. Baca pertanyaan di kalimat terakhir terlebih dahulu agar tahu variabel apa yang dicari.
2. Gunakan simbol ringkas: \`A > B\` (A di depan/lebih tinggi dari B), \`[A-C]\` (A dan C bersebelahan/terikat).
3. Kunci syarat yang paling pasti terlebih dahulu (misal: "D di posisi paling belakang" atau "I di hari Rabu").
4. Eliminasi pilihan jawaban secara bertahap tanpa harus melengkapi semua kemungkinan jika jawaban sudah tunggal.`,
  },
  {
    slug: 'tiu-numerik-deret-perbandingan-soal-cerita',
    title: 'TIU Numerik: Pola Deret, Perbandingan Senilai/Berbalik Nilai & Pecahan Cepat',
    category: 'TIU',
    subtopic: 'Numerik & Kuantitatif',
    summary: 'Daftar pecahan istimewa wajib hafal, trik mengenali deret 1–2 larik, dan rumus cepat perbandingan pekerja serta kecepatan.',
    readMinutes: 10,
    orderIndex: 4,
    content: `## 1. Tabel Pecahan Istimewa Wajib Hafal
- \`1/8 = 12,5%\` | \`3/8 = 37,5%\` | \`5/8 = 62,5%\` | \`7/8 = 87,5%\`
- \`1/6 = 16,67%\` | \`1/3 = 33,33%\` | \`2/3 = 66,67%\`
- \`1/5 = 20%\` | \`2/5 = 40%\` | \`3/5 = 60%\` | \`4/5 = 80%\`

## 2. Perbandingan Senilai vs. Berbalik Nilai
- **Senilai** (makin banyak A, makin banyak B — contoh: jarak vs bensin, waktu vs hasil cetak):
  \`A1 / B1 = A2 / B2\`
- **Berbalik Nilai** (makin banyak A, makin sedikit B — contoh: jumlah pekerja vs hari selesai, kecepatan vs waktu tempuh):
  \`A1 × B1 = A2 × B2\`

## 3. Membedah Deret Angka
- Jika angka naik/turun **stabil**: cek selisih tingkat 1 atau tingkat 2.
- Jika angka melonjak **tajam**: cek perkalian, pangkat (kuadrat/kubik), atau pola \`(n × 2) ± k\`.
- Jika angka naik-turun **tidak beraturan**: curigai **deret 2 larik** (loncat 1 angka) atau **3 larik** (loncat 2 angka).`,
  },
  {
    slug: 'tkp-pelayanan-publik-jejaring-profesionalisme',
    title: 'TKP Inti: Memilih Opsi Poin 5 pada Pelayanan Publik, Jejaring & Profesionalisme',
    category: 'TKP',
    subtopic: 'Pelayanan Publik & Profesionalisme',
    summary: 'Pola kata kunci bernilai poin 5 pada soal TKP dan jebakan opsi poin 4 yang sering mengecoh peserta SKD.',
    readMinutes: 7,
    orderIndex: 5,
    content: `## 1. Mengapa TKP Menentukan Kelulusan?
TKP memiliki **45 soal** dengan nilai ambang batas **166** (rata-rata minimal 3,69 per soal). Karena setiap opsi bernilai 1–5, memilih opsi poin 5 secara konsisten adalah kunci mengamankan skor 190+.

## 2. Karakteristik Opsi Poin 5
- **Pelayanan Publik**: mengutamakan kepentingan masyarakat, ramah, solutif, prosedural tanpa diskriminasi, serta responsif terhadap kelompok rentan (lansia/difabel).
- **Jejaring Kerja**: aktif membangun komunikasi lintas unit, menyelesaikan konflik berbasis data/tujuan bersama, dan mengakui kontribusi tim.
- **Profesionalisme**: disiplin, berani mengakui dan segera memperbaiki kesalahan, memprioritaskan tugas kantor di atas kepentingan pribadi saat jam kerja, dan terbuka terhadap kritik.

## 3. Cara Membedakan Poin 5 vs. Poin 4
Opsi poin 4 biasanya **positif tetapi pasif** (misal: "menerima aturan", "menunggu arahan"), sedangkan opsi poin 5 **positif, konkret, dan proaktif** (memberikan langkah solusi yang jelas tanpa melanggar SOP).`,
  },
  {
    slug: 'tkp-sosial-budaya-tik-anti-radikalisme',
    title: 'TKP Strategis: Adaptasi Sosial Budaya, Keamanan TIK & Anti-Radikalisme',
    category: 'TKP',
    subtopic: 'Sosial Budaya, TIK & Anti-Radikalisme',
    summary: 'Panduan menjawab soal kasus keberagaman, literasi keamanan siber ASN, serta penolakan tegas terhadap paham intoleran dan hoaks.',
    readMinutes: 7,
    orderIndex: 6,
    content: `## 1. Sosial Budaya
- Pilih sikap yang **inklusif, menghargai kearifan lokal, dan menjadi penengah** ketika muncul gesekan identitas.
- Hindari sikap eksklusif atau memaksakan kebiasaan pribadi kepada masyarakat setempat.

## 2. Teknologi Informasi & Komunikasi (TIK)
- Utamakan **adaptasi cepat**, membantu rekan yang kesulitan bertransisi ke sistem digital, serta kepatuhan **keamanan informasi** (menolak phishing, tidak memakai aplikasi tidak terverifikasi untuk dokumen rahasia, rutin mencadangkan data).

## 3. Anti-Radikalisme
- Kunci poin 5 pada Anti-Radikalisme: **tegas menolak paham bertentangan dengan Pancasila/NKRI**, tetapi tetap **santun, objektif, berbasis bukti/cek fakta**, dan menempuh jalur pembinaan atau pelaporan resmi (bukan main hakim sendiri atau menyebarkan balik di media sosial).`,
  },
];
