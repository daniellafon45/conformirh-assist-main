import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { OtpInput } from '@/components/auth/OtpInput';
import { toast } from 'sonner';

export function VerifyEmailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(60);
  const email =
    (location.state as any)?.email ||
    sessionStorage.getItem('pending_verify_email') ||
    '';

  useEffect(() => {
    if (!email) navigate('/signup');
  }, [email, navigate]);

  useEffect(() => {
    if (seconds <= 0) return;
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);

  const canSubmit = useMemo(() => otp.length === 6, [otp]);

  const verify = async () => {
    if (!email || !canSubmit) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'email',
      });
      if (error) throw error;

      const pendingFirstName = sessionStorage.getItem('pending_signup_first_name');
      const pendingLastName = sessionStorage.getItem('pending_signup_last_name');
      const { data: authData } = await supabase.auth.getUser();
      const authUserId = authData?.user?.id;
      if (authUserId) {
        const pendingPassword = sessionStorage.getItem('pending_signup_password');
        if (pendingPassword) {
          await supabase.auth.updateUser({ password: pendingPassword });
        }
        await supabase
          .from('profiles')
          .upsert({
            id: authUserId,
            email,
            first_name: pendingFirstName || null,
            last_name: pendingLastName || null,
            full_name: `${pendingFirstName || ''} ${pendingLastName || ''}`.trim() || null,
            updated_at: new Date().toISOString(),
          } as any);
      }

      sessionStorage.removeItem('pending_verify_email');
      sessionStorage.removeItem('pending_signup_first_name');
      sessionStorage.removeItem('pending_signup_last_name');
      sessionStorage.removeItem('pending_signup_password');
      toast.success('Adresse verifiee avec succes.');
      navigate('/onboarding');
    } catch {
      toast.error('Code invalide ou expiré. Réessayez.');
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
    toast.success(`Nouveau code envoyé à ${email}`);
    setSeconds(60);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Verifier votre courriel</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm text-muted-foreground">
            Un code a 6 chiffres a ete envoye a: <span className="font-semibold text-foreground">{email}</span>
          </p>
          <OtpInput value={otp} onChange={setOtp} />
          <Button className="w-full" onClick={verify} disabled={!canSubmit || loading}>
            {loading ? 'Verification...' : 'Verifier mon compte'}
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

