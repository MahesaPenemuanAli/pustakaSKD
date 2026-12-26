import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { hashPassword, setSessionCookie } from '@/lib/auth';

const registerSchema = z.object({
  name: z.string().min(2, 'Nama minimal 2 karakter').max(80),
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter'),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      return NextResponse.json({ error: 'Email sudah terdaftar.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const [created] = await db
      .insert(users)
      .values({
        name: parsed.data.name.trim(),
        email,
        passwordHash,
        role: 'USER',
      })
      .returning();

    await setSessionCookie({
      userId: created.id,
      email: created.email,
      name: created.name,
      role: created.role,
    });

    return NextResponse.json(
      {
        user: {
          userId: created.id,
          email: created.email,
          name: created.name,
          role: created.role,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json({ error: 'Gagal mendaftarkan akun.' }, { status: 500 });
  }
}
