# PustakaSKD — Aplikasi Belajar Persiapan SKD CPNS

Platform belajar dan simulasi CAT SKD CPNS berbasis **Next.js (App Router + TypeScript)**, **PostgreSQL 16**, **Drizzle ORM**, dan **Docker Compose**. Dirancang dengan estetika editorial bersih (*paper-ink-garuda*) yang fokus pada keterbacaan soal tanpa distraksi.

## Fitur Utama

1. **Tryout SKD 110 Soal (Standar CAT BKN)**
   - Komposisi otomatis: **30 TWK + 35 TIU + 45 TKP = 110 soal** dalam **100 menit**.
   - Penilaian resmi: TWK & TIU (+5 benar, 0 salah/kosong), TKP (skala 1–5 per opsi).
   - Evaluasi **Nilai Ambang Batas (NAB)**: TWK ≥ 65, TIU ≥ 80, TKP ≥ 166.
   - Antarmuka CAT split-pane dengan timer mundur `tabular-nums`, matriks navigasi 1–110, filter subtes, penanda *Ragu-Ragu*, simpan otomatis ke PostgreSQL, pintasan keyboard (`A`–`E`, `←`/`→`, `R`), dan Kartu Hasil + Pembahasan lengkap.
2. **Latihan Soal Kustom (Konfigurasi Admin)**
   - Admin bebas membuat paket latihan dengan **jumlah soal** (1–150), **durasi waktu** (1–240 menit), **kategori** (TWK, TIU, TKP, Campuran), **subtopik**, acak soal, target skor, serta mode **Pembahasan Langsung** atau **Mode Ujian**.
3. **Materi Belajar TWK, TIU, TKP**
   - Pembaca materi bergaya buku dengan format Markdown, pencarian, filter subtes, dan pelacakan progres (*Tandai Selesai Dipelajari*).
4. **Panel Admin & Impor Bank Soal Multi-Format (Ala Moodle)**
   - Tambah/Edit/Hapus soal manual (otomatis menyesuaikan kunci jawaban TWK/TIU atau bobot 1–5 untuk TKP).
   - Impor massal dengan **Pratinjau & Validasi** sebelum simpan untuk **5 format**:
     - **CSV** (`.csv`, deteksi otomatis pemisah koma/titik koma)
     - **JSON** (`.json`)
     - **Moodle XML** (`.xml`, termasuk dukungan bobot TKP `fraction="100/80/60/40/20"`)
     - **Aiken Format** (`.txt`, format teks populer Moodle)
     - **GIFT Format** (`.gift`, mendukung bobot persentase TKP `%100%`, `%80%`, dst.)
   - Ekspor seluruh bank soal ke **CSV** atau **JSON** + file contoh siap uji di folder `sample-imports/`.

## Cara Menjalankan dengan Docker (Rekomendasi)

### Prasyarat
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows/macOS) atau Docker Engine + Docker Compose v2 (Linux).

### Langkah Cepat
1. Ekstrak file zip proyek ini dan masuk ke folder proyek:
   ```bash
   cd pustaka-skd
   ```
2. (Opsional) Salin file environment contoh jika ingin mengubah kredensial bawaan:
   ```bash
   cp .env.example .env
   ```
3. Bangun dan jalankan container PostgreSQL + Next.js:
   ```bash
   docker compose up --build
   ```
   > Saat pertama kali berjalan, container `app` otomatis menunggu PostgreSQL siap, melakukan sinkronisasi skema via `drizzle-kit push`, dan menjalankan `seed.ts` (membuat akun bawaan, **110 soal SKD**, **4 paket latihan**, dan **6 modul materi**).
4. Buka browser dan akses:
   ```
   http://localhost:3000
   ```
5. Untuk menghentikan container:
   ```bash
   docker compose down
   ```
   *(Tambahkan `-v` jika ingin mereset ulang volume database PostgreSQL dari awal).*

## Akun Bawaan (Otomatis Dibuat Saat Seed)

| Peran | Email | Kata Sandi |
| :--- | :--- | :--- |
| **Administrator** | `admin@pustakaskd.local` | `admin123` |
| **Peserta SKD** | `peserta@pustakaskd.local` | `peserta123` |

*(Di halaman `/login` tersedia tombol pintasan 1-klik untuk mengisi akun Admin maupun Peserta).*

## Mode Pengembangan Lokal (Hot Reload Tanpa Rebuild Docker)

Jika ingin mengedit kode Next.js dengan hot-reload sambil tetap menjalankan PostgreSQL di Docker:
```bash
# 1. Jalankan PostgreSQL saja di background
docker compose up -d db

# 2. Instal dependensi lokal
npm install

# 3. Atur DATABASE_URL ke localhost
export DATABASE_URL="postgresql://cpns_user:cpns_pass@localhost:5432/pustaka_skd"

# 4. Sinkronisasi tabel & isi data awal
npm run db:push
npm run db:seed

# 5. Jalankan Next.js dev server
npm run dev
```

## Struktur Proyek
```
pustaka-skd/
├── docker-compose.yml       # Orkestrasi PostgreSQL 16 + Next.js
├── Dockerfile               # Multi-stage build Next.js standalone
├── docker-entrypoint.sh     # Auto drizzle-kit push + seed saat start
├── drizzle.config.ts        # Konfigurasi Drizzle ORM
├── sample-imports/          # 5 contoh file impor (CSV, JSON, Moodle XML, Aiken, GIFT)
└── src/
    ├── db/                  # Skema Drizzle, koneksi pg, & seed 110 soal SKD
    ├── lib/                 # Autentikasi JWT, mesin skor SKD, & parser multi-format Moodle
    ├── components/          # Navbar, CatExamRunner, MateriClient, AdminStudio
    └── app/                 # Halaman App Router & API Route Handlers
```
