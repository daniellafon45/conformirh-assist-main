import { useState } from 'react';
import { useCompany } from '@/hooks/useCompany';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Icon } from '@/components/ui/icon';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { postLoginPipeline } from '@/lib/auth-pipeline';
import { cleanupLegacyThemeKeys } from '@/lib/theme';
import { useTranslation } from 'react-i18next';

export function AuthPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { setActiveCompany } = useCompany();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data?.user) throw error || new Error('Echec de connexion');

      const { data: profile } = await supabase
        .from('profiles')
        .select('two_factor_enabled')
        .eq('id', data.user.id)
        .maybeSingle();

      if ((profile as any)?.two_factor_enabled) {
        await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
        sessionStorage.setItem('pending_2fa_email', email);
        toast.success(t('auth.two_fa_sent'));
        navigate('/verify-2fa', { state: { email } });
        return;
      }

      await postLoginPipeline({
        userId: data.user.id,
        navigate,
        setActiveCompany: async (companyId: string) => setActiveCompany.mutateAsync(companyId),
      });
      toast.success(t('auth.login_success'));
    } catch (err: any) {
      toast.error(err.message || t('auth.login_error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background font-sans">
      {/* LEFT PANEL - Vibrant Blue Presentation */}
      <div className="hidden lg:flex flex-col flex-1 bg-primary relative overflow-hidden items-center justify-center p-12">
        {/* Abstract background shapes */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-96 h-96 bg-black/10 rounded-full blur-3xl" />

        {/* Floating Mockup Cards */}
        <div className="relative w-full max-w-sm aspect-square mb-12">
          {/* Main Card */}
          <div className="absolute inset-0 bg-white rounded-3xl shadow-2xl p-6 flex flex-col items-center justify-center text-center transform shadow-black/20">
            <div className="w-20 h-20 rounded-full bg-blue-100 mb-4 overflow-hidden border-4 border-white shadow-md">
              <img src="https://i.pravatar.cc/150?img=47" alt="User" className="w-full h-full object-cover" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">Sarah Tremblay</h3>
            <p className="text-sm text-slate-500 mb-6">sarah.rh@entreprise.com</p>
            <Button className="w-full bg-primary hover:bg-primary/90 rounded-full h-12 shadow-lg shadow-primary/30">
              <Icon name="add" className="w-5 h-5 mr-2" /> Rapide & Conforme
            </Button>
          </div>

          {/* Floating Card Left */}
          <div className="absolute top-1/2 -ml-16 transform -translate-y-1/2 bg-white rounded-2xl shadow-xl p-4 w-40 shadow-black/10 transition-transform hover:-translate-y-2">
            <p className="text-xs text-slate-500 font-medium mb-1">Documents</p>
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-bold text-slate-800">1,534</span>
              <span className="text-xs text-green-500 font-bold">+ 7%</span>
            </div>
            {/* Fake chart */}
            <div className="mt-3 flex items-end gap-1 h-8 opacity-60">
              <div className="w-full bg-green-200 rounded-t-sm h-3" />
              <div className="w-full bg-green-200 rounded-t-sm h-5" />
              <div className="w-full bg-green-200 rounded-t-sm h-4" />
              <div className="w-full bg-primary rounded-t-sm h-full" />
              <div className="w-full bg-green-200 rounded-t-sm h-6" />
              <div className="w-full bg-green-200 rounded-t-sm h-7" />
            </div>
          </div>

          {/* Floating Card Top Right */}
          <div className="absolute top-8 -mr-12 right-0 bg-white rounded-2xl shadow-xl p-4 w-48 shadow-black/10">
             <p className="text-xs text-slate-500 font-medium mb-1">Total Utilisateurs</p>
             <div className="flex items-baseline justify-between mb-2">
                <span className="text-lg font-bold text-slate-800">4,234</span>
                <span className="text-xs text-green-500 font-bold">+ 19%</span>
             </div>
             {/* Fake bar chart */}
             <div className="flex items-end gap-1.5 h-6 opacity-80">
                <div className="w-1.5 bg-green-500 rounded-full h-3" />
                <div className="w-1.5 bg-green-300 rounded-full h-4" />
                <div className="w-1.5 bg-green-500 rounded-full h-full" />
                <div className="w-1.5 bg-slate-200 rounded-full h-2" />
                <div className="w-1.5 bg-green-400 rounded-full h-5" />
             </div>
          </div>
          
          {/* Orange floating circle */}
          <div className="absolute top-0 left-8 w-10 h-10 rounded-full bg-orange-400 shadow-lg shadow-orange-400/40 flex items-center justify-center transform -translate-y-4">
             <Icon name="send" className="w-5 h-5 text-white" />
          </div>
        </div>

        <div className="text-center text-white max-w-md z-10">
          <h1 className="text-4xl font-extrabold mb-4 tracking-tight">
            Conformi<span className="text-blue-200">RH</span>
          </h1>
          <h2 className="text-2xl font-bold mb-4 tracking-tight leading-tight">
            Rapide, Facile et Performant
          </h2>
          <p className="text-white/80 text-sm leading-relaxed">
            Générez des documents RH précis, adaptez-les automatiquement aux lois du Québec 
            et gérez la conformité de votre équipe en toute simplicité.
          </p>
        </div>
      </div>

      {/* RIGHT PANEL - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 lg:p-12 bg-background">
        <div className="w-full max-w-md">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-foreground mb-2">{t('auth.login_title')}</h2>
            <p className="text-muted-foreground text-sm">{t('auth.login_subtitle')}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-1 px-1">
                <Icon name="mail" className="w-5 h-5 text-primary" />
                <label className="font-semibold text-sm text-foreground">{t('auth.email')}</label>
              </div>
              <Input
                type="email"
                placeholder={t('auth.email_placeholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-12 border-2 focus-visible:ring-0 focus-visible:border-primary rounded-xl px-4 bg-transparent border-slate-200"
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-1 px-1">
                <Icon name="lock" className="w-5 h-5 text-primary" />
                <label className="font-semibold text-sm text-foreground">{t('auth.password')}</label>
              </div>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder={t('auth.password_placeholder')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="h-12 border-2 focus-visible:ring-0 focus-visible:border-primary rounded-xl px-4 bg-transparent border-slate-200 pr-12"
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  <Icon name={showPassword ? "visibility" : "visibility_off"} className="w-5 h-5" />
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl text-md transition-all shadow-md hover:shadow-lg"
              disabled={loading}
            >
              {loading ? <Icon name="progress_activity" className="animate-spin mr-2" /> : null}
              {t('auth.login_btn')}
            </Button>
            
            <div className="text-center mt-6">
              <p className="text-sm text-foreground font-medium">
                {t('auth.forgot_password')}{' '}
                <Link to="/forgot-password" className="text-primary hover:underline font-bold">{t('auth.click_here')}</Link>
              </p>
            </div>
            
            <div className="pt-4 px-8">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-slate-400 font-semibold">{t('auth.demo_mode')}</span>
                </div>
              </div>
              
              <Button
                type="button"
                variant="outline"
                className="w-full h-12 mt-4 border-2 border-slate-200 hover:border-primary hover:bg-primary/5 text-foreground font-semibold rounded-xl transition-all"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  try {
                    cleanupLegacyThemeKeys();
                    const demoEmail = import.meta.env.VITE_DEMO_USER_EMAIL || 'demo@conformirh.com';
                    const demoPassword = import.meta.env.VITE_DEMO_USER_PASSWORD || 'ConformiRH2026!';
                    const { data, error } = await supabase.auth.signInWithPassword({
                      email: demoEmail,
                      password: demoPassword,
                    });
                    if (error || !data?.user) throw error || new Error('Mode demo indisponible');
                    await postLoginPipeline({
                      userId: data.user.id,
                      navigate,
                      setActiveCompany: async (companyId: string) => setActiveCompany.mutateAsync(companyId),
                    });
                    toast.success(t('auth.demo_success'));
                  } catch (err: any) {
                    toast.error(t('auth.demo_error') + ': ' + (err?.message || ''));
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                🚀 {t('auth.demo_btn')}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full h-12 mt-2 border-2 border-slate-200 hover:border-primary hover:bg-primary/5 text-foreground font-semibold rounded-xl transition-all"
                onClick={() => navigate('/admin/login')}
              >
                <Icon name="lock" className="h-4 w-4 mr-2 text-slate-500" />
                {t('auth.admin_btn')}
              </Button>
            </div>

            <div className="mt-8 text-center px-8 text-sm">
              <div className="space-y-1">
                <Link to="/signup" className="text-primary hover:underline font-bold">
                  {t('auth.create_account')}
                </Link>
                <div>
                  <Link to="/forgot-password" className="text-xs text-muted-foreground hover:text-primary">
                    {t('auth.forgot_password')} <strong className="text-foreground">{t('auth.click_here')}</strong>
                  </Link>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
