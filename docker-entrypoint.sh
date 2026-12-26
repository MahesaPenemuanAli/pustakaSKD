#!/bin/sh
set -e

echo "[PustakaSKD] Sinkronisasi skema database PostgreSQL via Drizzle..."
npx drizzle-kit push --force

echo "[PustakaSKD] Menjalankan seed awal (idempoten: akun, 110 soal SKD, paket latihan, materi)..."
npx tsx src/db/seed.ts

echo "[PustakaSKD] Menjalankan server Next.js di port 3000..."
exec node server.js
