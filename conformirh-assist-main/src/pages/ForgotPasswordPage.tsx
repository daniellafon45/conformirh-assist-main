import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { AuthSplitLayout } from '@/components/auth/AuthSplitLayout';
import { useTranslation } from 'react-i18next';

const RESEND_COOLDOWN_SEC = 60;

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const id = window.setInterval(() => {
      setResendSeconds((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendSeconds]);

  const sendResetEmail = async () => {
    setError('');
    if (!email || !/\S+@\S+\.\S+/.test(email.trim())) {
      setError(t('forgot_password.invalid_email'));
      return;
    }
    setLoading(true);
    const { error: supabaseError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (supabaseError) {
      console.error(supabaseError);
    }
    setSent(true);
    setResendSeconds(RESEND_COOLDOWN_SEC);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendResetEmail();
  };

  const handleResend = async () => {
    if (resendSeconds > 0 || loading) return;
    await sendResetEmail();
  };

  return (
    <AuthSplitLayout>
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-foreground mb-2">{t('forgot_password.title')}</h2>
          {!sent && <p className="text-muted-foreground text-sm">{t('forgot_password.subtitle')}</p>}
        </div>

        {!sent ? (
          <form onSubmit={handleForgotPassword} className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-1 px-1">
                <Icon name="mail" className="w-5 h-5 text-primary" />
                <Label htmlFor="forgot-email" className="font-semibold text-sm text-foreground">
                  {t('forgot_password.email_label')} <span className="text-destructive">*</span>
                </Label>
              </div>
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                placeholder={t('forgot_password.email_placeholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 border-2 focus-visible:ring-0 focus-visible:border-primary rounded-xl px-4 bg-transparent border-slate-200"
              />
              {error ? <p className="text-sm text-destructive px-1">{error}</p> : null}
            </div>

            <Button
              type="submit"
              className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl text-md shadow-md"
              disabled={loading}
            >
              {loading ? <Icon name="progress_activity" className="animate-spin mr-2" /> : null}
              {t('forgot_password.send_link')}
            </Button>

            <p className="text-center">
              <Link to="/login" className="text-sm text-primary hover:underline font-semibold inline-flex items-center gap-1">
                <Icon name="arrow_back" className="w-4 h-4" />
                {t('forgot_password.back_login')}
              </Link>
            </p>
          </form>
        ) : (
          <div className="space-y-6 text-center">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 dark:bg-emerald-950/30 dark:border-emerald-800 p-6 space-y-3">
              <p className="text-lg font-bold text-emerald-800 dark:text-emerald-200">{t('forgot_password.sent_title')}</p>
              <p className="text-sm text-muted-foreground leading-relaxed">{t('forgot_password.sent_body', { email })}</p>
              <p className="text-sm text-muted-foreground">{t('forgot_password.sent_expiry')}</p>
            </div>

            <div className="space-y-3">
              <Button
                type="button"
                variant="outline"
                className="w-full h-12 rounded-xl border-2"
                disabled={resendSeconds > 0 || loading}
                onClick={() => void handleResend()}
              >
                {loading
                  ? t('forgot_password.sending')
                  : resendSeconds > 0
                    ? t('forgot_password.resend_wait', { seconds: resendSeconds })
                    : t('forgot_password.resend')}
              </Button>
              <Link to="/login" className="text-sm text-primary hover:underline font-semibold inline-flex items-center justify-center gap-1 w-full">
                <Icon name="arrow_back" className="w-4 h-4" />
                {t('forgot_password.back_login')}
              </Link>
            </div>
          </div>
        )}
      </div>
    </AuthSplitLayout>
  );
}
