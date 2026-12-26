'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, KeyRound, Loader2, Shield, UserCheck } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const endpoint = tab === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload = tab === 'login' ? { email, password } : { name, email, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Autentikasi gagal.');
        setLoading(false);
        return;
      }
      router.push('/');
      router.refresh();
    } catch {
      setError('Gagal terhubung ke server.');
      setLoading(false);
    }
  }

  function fillDemo(role: 'admin' | 'peserta') {
    setTab('login');
    setError(null);
    if (role === 'admin') {
      setEmail('admin@pustakaskd.local');
      setPassword('admin123');
    } else {
      setEmail('peserta@pustakaskd.local');
      setPassword('peserta123');
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left Editorial Spec Panel */}
      <aside className="hidden flex-col justify-between border-r border-paper-300 bg-ink-950 p-10 text-paper-100 lg:col-span-5 lg:flex">
        <div>
          <div className="flex items-center gap-3">
            <svg width="30" height="30" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect width="28" height="28" rx="4" fill="#F6F5F1" />
              <path d="M7 8H15.5C18.5 8 20.5 9.8 20.5 12.5C20.5 15.2 18.5 17 15.5 17H10.5V21H7V8Z" fill="#18191C" />
              <rect x="10.5" y="10.8" width="4.8" height="3.4" rx="1" fill="#B91C1C" />
            </svg>
            <span className="font-serif text-xl font-semibold tracking-tight">
              Pustaka<span className="text-red-400">SKD</span>
            </span>
          </div>

          <h1 className="mt-12 font-serif text-4xl font-medium leading-tight tracking-tight text-white">
            Simulasi CAT BKN &amp; Pustaka Persiapan CPNS Terstruktur.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-paper-300">
            Dirancang tanpa distraksi untuk melatih akurasi dan manajemen waktu Seleksi Kompetensi Dasar (TWK, TIU, TKP) secara lokal di lingkungan Anda sendiri.
          </p>

          <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-paper-300">Tryout SKD</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-white">110 Soal</dd>
              <dd className="text-xs text-paper-300">100 menit · CAT</dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-paper-300">Ambang Batas</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-white">65/80/166</dd>
              <dd className="text-xs text-paper-300">TWK · TIU · TKP</dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-paper-300">Impor Bank Soal</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-white">5 Format</dd>
              <dd className="text-xs text-paper-300">CSV, JSON, Moodle</dd>
            </div>
          </dl>
        </div>

        <p className="font-mono text-xs text-paper-300/70">
          Next.js App Router · PostgreSQL 16 · Drizzle ORM · Docker Ready
        </p>
      </aside>

      {/* Right Auth Form */}
      <main className="flex flex-col justify-center bg-paper-100 px-6 py-12 lg:col-span-7 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <span className="font-serif text-2xl font-semibold text-ink-950">
              Pustaka<span className="text-garuda-600">SKD</span>
            </span>
          </div>

          <div className="rounded-lg border border-paper-300 bg-white p-7 shadow-sm">
            <div className="flex border-b border-paper-200 pb-4">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setError(null);
                }}
                className={`mr-6 pb-1 text-sm font-semibold transition-colors ${
                  tab === 'login'
                    ? 'border-b-2 border-garuda-600 text-ink-950'
                    : 'text-ink-500 hover:text-ink-900'
                }`}
              >
                Masuk Akun
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setError(null);
                }}
                className={`pb-1 text-sm font-semibold transition-colors ${
                  tab === 'register'
                    ? 'border-b-2 border-garuda-600 text-ink-950'
                    : 'text-ink-500 hover:text-ink-900'
                }`}
              >
                Daftar Peserta Baru
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {tab === 'register' ? (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Mahesa Ali"
                    className="w-full rounded-md border border-paper-300 bg-paper-50 px-3.5 py-2.5 text-sm text-ink-950 outline-none focus:border-ink-900 focus:bg-white"
                  />
                </div>
              ) : null}

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                  Alamat Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-md border border-paper-300 bg-paper-50 px-3.5 py-2.5 text-sm text-ink-950 outline-none focus:border-ink-900 focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-700">
                  Kata Sandi
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-md border border-paper-300 bg-paper-50 px-3.5 py-2.5 text-sm text-ink-950 outline-none focus:border-ink-900 focus:bg-white"
                />
              </div>

              {error ? (
                <div className="rounded-md border border-garuda-200 bg-garuda-50 px-3.5 py-2.5 text-xs font-medium text-garuda-700">
                  {error}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-garuda-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-garuda-700 disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>{tab === 'login' ? 'Masuk ke Ruang Belajar' : 'Buat Akun Peserta'}</span>
                {!loading ? <ArrowRight className="h-4 w-4" /> : null}
              </button>
            </form>

            {/* Quick Local Dev Credential Shortcuts */}
            <div className="mt-6 border-t border-paper-200 pt-5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-700">
                <KeyRound className="h-3.5 w-3.5 text-ink-500" />
                <span>Akun Bawaan Lokal (Klik untuk isi otomatis)</span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => fillDemo('admin')}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-paper-300 bg-paper-50 px-3 py-2 text-xs font-medium text-ink-800 transition-colors hover:border-ink-900 hover:bg-white"
                >
                  <Shield className="h-3.5 w-3.5 text-garuda-600" />
                  Admin (Kelola Soal)
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('peserta')}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-paper-300 bg-paper-50 px-3 py-2 text-xs font-medium text-ink-800 transition-colors hover:border-ink-900 hover:bg-white"
                >
                  <UserCheck className="h-3.5 w-3.5 text-emerald-700" />
                  Peserta SKD
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
