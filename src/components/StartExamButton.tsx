'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StartExamButtonProps {
  mode: 'TRYOUT_SKD' | 'LATIHAN';
  packageId?: number;
  label: string;
  variant?: 'primary' | 'secondary';
  className?: string;
}

export function StartExamButton({
  mode,
  packageId,
  label,
  variant = 'primary',
  className,
}: StartExamButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, packageId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal memulai sesi.');
        setLoading(false);
        return;
      }
      router.push(`/ujian/${data.attempt.id}`);
    } catch {
      setError('Terjadi kesalahan jaringan.');
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      <button
        onClick={handleStart}
        disabled={loading}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60',
          variant === 'primary'
            ? 'bg-garuda-600 text-white hover:bg-garuda-700'
            : 'border border-ink-900 bg-white text-ink-900 hover:bg-ink-900 hover:text-white',
          className
        )}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        <span>{loading ? 'Menyiapkan lembar ujian...' : label}</span>
        {!loading ? <ArrowRight className="h-4 w-4" /> : null}
      </button>
      {error ? <p className="text-xs font-medium text-garuda-600">{error}</p> : null}
    </div>
  );
}
