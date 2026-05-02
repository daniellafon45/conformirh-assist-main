import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useCompany } from '@/hooks/useCompany';
import { postLoginPipeline } from '@/lib/auth-pipeline';
import { toast } from 'sonner';

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { setActiveCompany } = useCompany();

  useEffect(() => {
    const run = async () => {
      const { data, error } = await supabase.auth.exchangeCodeForSession(window.location.href);
      if (error || !data?.session?.user) {
        navigate('/login?error=callback_failed');
        return;
      }
      try {
        await postLoginPipeline({
          userId: data.session.user.id,
          navigate,
          setActiveCompany: async (companyId: string) => setActiveCompany.mutateAsync(companyId),
        });
      } catch {
        toast.error('Erreur de redirection apres confirmation.');
        navigate('/login');
      }
    };
    run();
  }, [navigate, setActiveCompany]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-sm text-muted-foreground">Connexion en cours...</p>
    </div>
  );
}

