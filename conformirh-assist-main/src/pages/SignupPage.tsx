import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { toast } from 'sonner';

function passwordScore(password: string): 0 | 1 | 2 | 3 {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  return score as 0 | 1 | 2 | 3;
}

function getErrorMessage(error: any) {
  const m = String(error?.message || '');
  const map: Record<string, string> = {
    'User already registered': 'Un compte existe déjà avec cette adresse courriel.',
    'Password should be at least 6 characters': 'Le mot de passe doit contenir au moins 8 caractères.',
    'Invalid email': 'Adresse courriel invalide.',
    'Email rate limit exceeded': 'Trop de tentatives. Attendez quelques minutes.',
  };
  return map[m] || 'Une erreur est survenue. Réessayez.';
}

export function SignupPage() {
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailExistsError, setEmailExistsError] = useState('');

  const pScore = useMemo(() => passwordScore(password), [password]);
  const firstNameValid = firstName.trim().length >= 2;
  const lastNameValid = lastName.trim().length >= 2;
  const emailValid = useMemo(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), [email]);
  const passwordValid = password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password);
  const matches = confirmPassword.length > 0 && password === confirmPassword;

  const canSubmit =
    firstNameValid &&
    lastNameValid &&
    emailValid &&
    passwordValid &&
    matches &&
    accepted &&
    !emailExistsError;

  const strengthLabel = pScore <= 1 ? 'Faible' : pScore === 2 ? 'Moyen' : 'Fort';
  const strengthBarClass = pScore <= 1 ? 'bg-red-500' : pScore === 2 ? 'bg-amber-500' : 'bg-emerald-500';
  const strengthWidth = pScore <= 1 ? '33%' : pScore === 2 ? '66%' : '100%';

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setEmailExistsError('');
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          data: { full_name: `${firstName.trim()} ${lastName.trim()}`.trim() },
        },
      });
      if (error) throw error;

      sessionStorage.setItem('pending_verify_email', email);
      sessionStorage.setItem('pending_signup_first_name', firstName.trim());
      sessionStorage.setItem('pending_signup_last_name', lastName.trim());
      sessionStorage.setItem('pending_signup_password', password);
      toast.success('Compte créé. Vérifiez votre courriel.');
      navigate('/verify-email', { state: { email } });
    } catch (err: any) {
      const msg = getErrorMessage(err);
      if (String(err?.message || '').includes('User already registered')) {
        setEmailExistsError(msg);
      }
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background font-sans">
      <div className="hidden lg:flex flex-col flex-1 bg-primary relative overflow-hidden items-center justify-center p-12">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-96 h-96 bg-black/10 rounded-full blur-3xl" />
        <div className="relative w-full max-w-sm aspect-square mb-12">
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
        </div>
        <div className="text-center text-white max-w-md z-10">
          <h1 className="text-4xl font-extrabold mb-4 tracking-tight">Conformi<span className="text-blue-200">RH</span></h1>
          <h2 className="text-2xl font-bold mb-4 tracking-tight leading-tight">Rapide, Facile et Performant</h2>
          <p className="text-white/80 text-sm leading-relaxed">
            Générez des documents RH précis, adaptez-les automatiquement aux lois du Québec et gérez la conformité de votre équipe.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 lg:p-12 bg-background">
        <div className="w-full max-w-xl">
          <div className="text-center mb-8">
            <h2 className="text-4xl font-bold text-foreground mb-2">Créer un compte</h2>
            <p className="text-muted-foreground text-sm">Gérez votre conformité RH en un clic</p>
          </div>

          <form onSubmit={handleSignup} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="font-semibold text-sm text-foreground">Prénom *</label>
                <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} className="h-12 border-2 rounded-xl px-4 border-slate-200" />
                {firstName && !firstNameValid && <p className="text-xs text-red-500">Minimum 2 caractères</p>}
              </div>
              <div className="space-y-2">
                <label className="font-semibold text-sm text-foreground">Nom *</label>
                <Input value={lastName} onChange={(e) => setLastName(e.target.value)} className="h-12 border-2 rounded-xl px-4 border-slate-200" />
                {lastName && !lastNameValid && <p className="text-xs text-red-500">Minimum 2 caractères</p>}
              </div>
            </div>

            <div className="space-y-2">
              <label className="font-semibold text-sm text-foreground">Adresse courriel *</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailExistsError('');
                }}
                className="h-12 border-2 rounded-xl px-4 border-slate-200"
              />
              {!emailValid && email && <p className="text-xs text-red-500">Adresse courriel invalide</p>}
              {emailExistsError && <p className="text-xs text-red-500">{emailExistsError}</p>}
            </div>

            <div className="space-y-2">
              <label className="font-semibold text-sm text-foreground">Mot de passe *</label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 border-2 rounded-xl px-4 pr-12 border-slate-200"
                />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <Icon name={showPassword ? "visibility" : "visibility_off"} className="w-5 h-5" />
                </button>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className={`h-full transition-all ${strengthBarClass}`} style={{ width: strengthWidth }} />
              </div>
              <p className="text-xs text-slate-500">{strengthLabel}</p>
              {password && !passwordValid && (
                <p className="text-xs text-red-500">8 caractères minimum, 1 majuscule et 1 chiffre</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="font-semibold text-sm text-foreground">Confirmer le mot de passe *</label>
              <div className="relative">
                <Input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-12 border-2 rounded-xl px-4 pr-12 border-slate-200"
                />
                <button type="button" onClick={() => setShowConfirmPassword((v) => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <Icon name={showConfirmPassword ? "visibility" : "visibility_off"} className="w-5 h-5" />
                </button>
              </div>
              {confirmPassword.length > 0 && (
                <p className={`text-xs ${matches ? 'text-emerald-600' : 'text-red-500'}`}>
                  {matches ? '✓ Les mots de passe correspondent' : '✗ Les mots de passe ne correspondent pas'}
                </p>
              )}
            </div>

            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5" />
              <span>J'accepte les conditions d'utilisation et la politique de confidentialité</span>
            </label>

            <Button
              type="submit"
              className={`w-full h-12 rounded-xl font-bold transition-all ${canSubmit ? 'bg-primary hover:bg-primary/90 text-white' : 'bg-slate-300 text-white cursor-not-allowed'}`}
              disabled={!canSubmit || loading}
            >
              {loading ? 'Création...' : 'Créer mon compte'}
            </Button>

            <p className="text-sm text-center">
              Déjà un compte ? <Link className="text-primary hover:underline font-bold" to="/login">Se connecter</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

