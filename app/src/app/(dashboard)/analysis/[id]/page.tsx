import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import AnalysisDashboard from '@/components/analysis/AnalysisDashboard';
import { AnalysisError } from '@/components/analysis/AnalysisError';
import type { Analysis } from '@/lib/analysis';

type AnalysisParams = { id: string };

export default async function AnalysisPage({
  params,
}: {
  params: Promise<AnalysisParams>;
}) {
  const { id } = await params;

  if (!id) {
    redirect('/dashboard');
  }

  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData?.user) {
    redirect('/sign-in');
  }

  const { data, error } = await supabase
    .from('analyses')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) {
    return <AnalysisError message="Analysis not found or you do not have access to it." />;
  }

  return <AnalysisDashboard analysis={data as Analysis} />;
}
