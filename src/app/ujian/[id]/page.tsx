import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { CatExamRunner } from '@/components/CatExamRunner';

export const dynamic = 'force-dynamic';

export default async function UjianDetailPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const attemptId = Number(params.id);
  if (!attemptId) redirect('/');

  return <CatExamRunner attemptId={attemptId} />;
}
