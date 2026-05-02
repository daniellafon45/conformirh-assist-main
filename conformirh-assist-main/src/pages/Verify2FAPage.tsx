import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { OtpInput } from '@/components/auth/OtpInput';
import { toast } from 'sonner';
import { useCompany } from '@/hooks/useCompany';
import { postLoginPipeline } from '@/lib/auth-pipeline';
import { useAuth } from '@/hooks/useAuth';

export function Verify2FAPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { setActiveCompany } = useCompany();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(60);
  const email = (location.state as any)?.email || sessionStorage.getItem('pending_2fa_email') || '';

  useEffect(() => {
    if (!email) navigate('/login');
  }, [email, navigate]);

  useEffect(() => {
    if (seconds <= 0) return;
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);

  const canSubmit = useMemo(() => otp.length === 6, [otp]);

  const verify = async () => {
    if (!email || !canSubmit || !user) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'email',
      });
      if (error) throw error;
      await supabase
        .from('profiles')
        .update({ two_factor_verified_at: new Date().toISOString() })
        .eq('id', user.id);

      sessionStorage.removeItem('pending_2fa_email');
      await postLoginPipeline({
        userId: user.id,
        navigate,
        setActiveCompany: async (companyId: string) => setActiveCompany.mutateAsync(companyId),
      });
    } catch {
      toast.error('Code invalide ou expire.');
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (!email || seconds > 0) return;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false },
    });
    if (error) {
      toast.error('Impossible de renvoyer le code.');
      return;
    }
    setSeconds(60);
    toast.success('Nouveau code envoye.');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Double authentification</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm text-muted-foreground">
            Entrez le code envoye a <span className="font-semibold text-foreground">{email}</span>
          </p>
          <OtpInput value={otp} onChange={setOtp} />
          <Button className="w-full" onClick={verify} disabled={!canSubmit || loading}>
            {loading ? 'Verification...' : 'Verifier'}
          </Button>
          <div className="text-sm text-center">
            <button onClick={resend} className="text-primary font-semibold disabled:opacity-50" disabled={seconds > 0}>
              Renvoyer le code{seconds > 0 ? ` (${seconds}s)` : ''}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

