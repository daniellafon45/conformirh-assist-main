import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

const devDemoEmail = (import.meta.env.VITE_DEMO_USER_EMAIL ?? '').trim();
const devDemoPassword = (import.meta.env.VITE_DEMO_USER_PASSWORD ?? '').trim();
const showDevCredentials =
  import.meta.env.DEV && devDemoEmail.length > 0 && devDemoPassword.length > 0;

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const signInRes = await supabase.auth.signInWithPassword({ email, password });
      if (signInRes.error) throw signInRes.error;
      const uid = signInRes.data.user?.id;
      if (!uid) {
        await supabase.auth.signOut();
        toast.error('Session invalide après connexion');
        return;
      }
      const roleRes = await supabase.from('profiles').select('role').eq('id', uid).maybeSingle();
      if (roleRes.error) {
        await supabase.auth.signOut();
        toast.error(roleRes.error.message || 'Impossible de vérifier le profil');
        return;
      }
      const finalRole = (roleRes.data as { role?: string } | null)?.role;
      if (finalRole !== 'admin') {
        await supabase.auth.signOut();
        toast.error("Accès non autorisé : le compte doit avoir le rôle « admin » en base (exécuter les migrations / seed).");
        return;
      }
      localStorage.removeItem('conformirh_admin_override');
      navigate('/admin/dashboard', { replace: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erreur de connexion administrateur';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon name="admin_panel_settings" className="h-5 w-5 text-primary" />
            ConformiRH <span className="text-xs text-slate-500">Administration</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {showDevCredentials ? (
            <div className="mb-4 p-3 rounded-lg border bg-amber-50 border-amber-200 text-xs text-amber-950">
              <p className="font-semibold mb-1">Raccourci développement uniquement</p>
              <p>
                Renseignez <span className="font-mono">VITE_DEMO_USER_EMAIL</span> et{' '}
                <span className="font-mono">VITE_DEMO_USER_PASSWORD</span> dans <span className="font-mono">.env</span>{' '}
                (compte déjà promu admin via migration seed).
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2 border-amber-300"
                onClick={() => {
                  setEmail(devDemoEmail);
                  setPassword(devDemoPassword);
                }}
              >
                Remplir depuis .env (dev)
              </Button>
            </div>
          ) : null}
          <form className="space-y-4" onSubmit={onSubmit}>
            <Input placeholder="Email admin" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Input type="password" placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Button className="w-full" type="submit" disabled={loading}>
              {loading ? 'Connexion...' : 'Connexion administrateur'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
