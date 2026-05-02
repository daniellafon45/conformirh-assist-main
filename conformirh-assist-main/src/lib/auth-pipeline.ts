import { supabase } from '@/lib/supabase';
import { syncNewAdminTemplates } from '@/lib/user-sync';
import { loadUserLanguage } from '@/lib/language';

export async function postLoginPipeline(args: {
  userId: string;
  navigate: (path: string) => void;
  setActiveCompany: (companyId: string) => Promise<unknown>;
}) {
  const { userId, navigate, setActiveCompany } = args;
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  const p = (profile || {}) as any;

  await loadUserLanguage(userId);

  if (!p.onboarding_completed) {
    navigate('/onboarding');
    return;
  }

  syncNewAdminTemplates(userId).catch(console.error);

  if (p.active_company_id) {
    await setActiveCompany(p.active_company_id);
  } else {
    const { data: companies } = await supabase
      .from('companies')
      .select('id')
      .eq('user_id', userId)
      .limit(1);
    if (companies?.[0]?.id) {
      await setActiveCompany(companies[0].id);
    }
  }

  navigate('/dashboard');
}

