'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BookOpen, ClipboardCheck, LayoutDashboard, LogOut, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NavbarProps {
  user: {
    name: string;
    email: string;
    role: 'USER' | 'ADMIN';
  };
}

export function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: '/', label: 'Beranda', icon: LayoutDashboard },
    { href: '/tryout', label: 'Tryout SKD 110', icon: ClipboardCheck },
    { href: '/latihan', label: 'Latihan Soal', icon: SlidersHorizontal },
    { href: '/materi', label: 'Materi', icon: BookOpen },
  ];

  if (user.role === 'ADMIN') {
    navItems.push({ href: '/admin', label: 'Panel Admin', icon: ShieldCheck });
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-paper-300 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <svg
              width="26"
              height="26"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect width="28" height="28" rx="4" fill="#18191C" />
              <path d="M7 8H15.5C18.5 8 20.5 9.8 20.5 12.5C20.5 15.2 18.5 17 15.5 17H10.5V21H7V8Z" fill="#F6F5F1" />
              <rect x="10.5" y="10.8" width="4.8" height="3.4" rx="1" fill="#B91C1C" />
            </svg>
            <span className="font-serif text-lg font-semibold tracking-tight text-ink-950">
              Pustaka<span className="text-garuda-600">SKD</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-paper-200 text-ink-950'
                      : 'text-ink-500 hover:bg-paper-100 hover:text-ink-900'
                  )}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-semibold text-ink-900 leading-tight">{user.name}</p>
            <p className="font-mono text-[11px] uppercase tracking-wider text-ink-500">
              {user.role === 'ADMIN' ? 'Administrator' : 'Peserta SKD'}
            </p>
          </div>
          <button
            onClick={handleLogout}
            title="Keluar"
            className="inline-flex items-center gap-1.5 rounded-md border border-paper-300 bg-paper-50 px-2.5 py-1.5 text-xs font-medium text-ink-700 transition-colors hover:border-ink-400 hover:bg-white hover:text-ink-950"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav className="flex items-center gap-1 overflow-x-auto border-b border-paper-300 bg-white px-4 py-1.5 md:hidden">
        {navItems.map((item) => {
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium',
                active ? 'bg-ink-900 text-white' : 'text-ink-600'
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
