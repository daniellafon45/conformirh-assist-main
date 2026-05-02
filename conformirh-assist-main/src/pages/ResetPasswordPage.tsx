import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { AuthSplitLayout } from '@/components/auth/AuthSplitLayout';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

const RECOVERY_FLAG = 'conformirh_password_recovery_pending';

function passwordHasUppercase(p: string) {
  return /[A-ZÀ-Ÿ]/.test(p);
}

function passwordHasDigit(p: string) {
  return /\d/.test(p);
}

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [exchanging, setExchanging] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(RECOVERY_FLAG) === '1') {
        setReady(true);
      }
    } catch {
      /* ignore */
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        try {
          sessionStorage.setItem(RECOVERY_FLAG, '1');
        } catch {
          /* ignore */
        }
        setReady(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    if (!code) return;

    let cancelled = false;
    setExchanging(true);
    void (async () => {
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(window.location.href);
      if (cancelled) return;
      setExchanging(false);
      if (!exchangeError) {
        try {
          sessionStorage.setItem(RECOVERY_FLAG, '1');
        } catch {
          /* ignore */
        }
        setReady(true);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (ready || exchanging) return;
    const timer = window.setTimeout(() => {
      navigate('/forgot-password', { replace: true });
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [ready, exchanging, navigate]);

  const lenOk = password.length >= 8;
  const upperOk = passwordHasUppercase(password);
  const digitOk = passwordHasDigit(password);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError(t('reset_password.err_len'));
      return;
    }
    if (!passwordHasUppercase(password)) {
      setError(t('reset_password.err_upper'));
      return;
    }
    if (!passwordHasDigit(password)) {
      setError(t('reset_password.err_digit'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('reset_password.err_match'));
      return;
    }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (updateError) {
      setError(t('reset_password.err_generic', { message: updateError.message }));
      return;
    }

    try {
      sessionStorage.removeItem(RECOVERY_FLAG);
    } catch {
      /* ignore */
    }
    toast.success(t('reset_password.success_toast'));
    await supabase.auth.signOut();
    navigate('/login', { replace: true });
  };

  if (!ready) {
    return (
      <AuthSplitLayout>
        <div className="w-full max-w-md text-center space-y-4">
          <Icon name="progress_activity" className="w-10 h-10 animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground text-sm">
            {exchanging ? t('reset_password.validating') : t('reset_password.checking')}
          </p>
          <p className="text-xs text-muted-foreground">{t('reset_password.redirect_hint')}</p>
        </div>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout>
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-foreground mb-2">{t('reset_password.title')}</h2>
          <p className="text-muted-foreground text-sm">{t('reset_password.subtitle')}</p>
        </div>

        <form onSubmit={handleResetPassword} className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-1 px-1">
              <Icon name="lock" className="w-5 h-5 text-primary" />
              <Label htmlFor="reset-password" className="font-semibold text-sm text-foreground">
                {t('reset_password.new_password')} <span className="text-destructive">*</span>
              </Label>
            </div>
            <div className="relative">
              <Input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 border-2 focus-visible:ring-0 focus-visible:border-primary rounded-xl px-4 pr-12 bg-transparent border-slate-200"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                aria-label={showPassword ? t('reset_password.hide_password') : t('reset_password.show_password')}
              >
                <Icon name={showPassword ? 'visibility' : 'visibility_off'} className="w-5 h-5" />
              </button>
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs px-1">
              <li className={cn('flex items-center gap-1', lenOk ? 'text-emerald-600' : 'text-muted-foreground')}>
                <Icon name={lenOk ? 'check_circle' : 'radio_button_unchecked'} className="w-4 h-4" />
                {t('reset_password.rule_len')}
              </li>
              <li className={cn('flex items-center gap-1', upperOk ? 'text-emerald-600' : 'text-muted-foreground')}>
                <Icon name={upperOk ? 'check_circle' : 'radio_button_unchecked'} className="w-4 h-4" />
                {t('reset_password.rule_upper')}
              </li>
              <li className={cn('flex items-center gap-1', digitOk ? 'text-emerald-600' : 'text-muted-foreground')}>
                <Icon name={digitOk ? 'check_circle' : 'radio_button_unchecked'} className="w-4 h-4" />
                {t('reset_password.rule_digit')}
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-1 px-1">
              <Icon name="lock" className="w-5 h-5 text-primary" />
              <Label htmlFor="reset-password-confirm" className="font-semibold text-sm text-foreground">
                {t('reset_password.confirm')} <span className="text-destructive">*</span>
              </Label>
            </div>
            <div className="relative">
              <Input
                id="reset-password-confirm"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-12 border-2 focus-visible:ring-0 focus-visible:border-primary rounded-xl px-4 pr-12 bg-transparent border-slate-200"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                aria-label={showConfirm ? t('reset_password.hide_confirm') : t('reset_password.show_confirm')}
              >
                <Icon name={showConfirm ? 'visibility' : 'visibility_off'} className="w-5 h-5" />
              </button>
            </div>
          </div>

          {error ? <p className="text-sm text-destructive px-1">{error}</p> : null}

          <Button
            type="submit"
            className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl shadow-md"
            disabled={loading}
          >
            {loading ? <Icon name="progress_activity" className="animate-spin mr-2" /> : null}
            {t('reset_password.submit')}
          </Button>

          <p className="text-center">
            <Link to="/login" className="text-sm text-primary hover:underline font-semibold">
              {t('reset_password.back_login')}
            </Link>
          </p>
        </form>
      </div>
    </AuthSplitLayout>
  );
}
