import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const items = [
  { to: '/admin/dashboard', label: 'Tableau de bord', icon: 'bar_chart' },
  { to: '/admin/modeles', label: 'Modèles de documents', icon: 'description' },
  { to: '/admin/formation-ia', label: 'Formation IA', icon: 'psychology' },
  { to: '/admin/prompts', label: 'Prompts système', icon: 'auto_awesome' },
  { to: '/admin/annonces', label: 'Annonces', icon: 'campaign' },
  { to: '/admin/veille-legale', label: 'Veille légale', icon: 'gavel' },
  { to: '/admin/mentions-legales', label: 'Mentions légales', icon: 'balance' },
  { to: '/admin/utilisateurs', label: 'Utilisateurs', icon: 'group' },
  { to: '/admin/parametres', label: 'Paramètres admin', icon: 'settings' },
];

export function AdminLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const title = items.find((i) => location.pathname.startsWith(i.to))?.label || 'Administration';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-72 bg-slate-900 text-white p-4 flex flex-col">
        <div className="mb-6">
          <p className="text-xl font-black">ConformiRH</p>
          <p className="text-xs text-white/70">Administration</p>
        </div>
        <div className="space-y-1 flex-1">
          {items.map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 px-3 py-2 rounded-lg text-sm',
                  isActive ? 'bg-white/15 text-white' : 'text-white/80 hover:bg-white/10'
                )
              }
            >
              <Icon name={i.icon} className="h-4 w-4" />
              <span>{i.label}</span>
            </NavLink>
          ))}
        </div>
        <div className="pt-3 border-t border-white/15 space-y-2">
          <Button
            variant="outline"
            className="w-full justify-start rounded-full border-slate-200 bg-white text-black hover:bg-slate-100 hover:text-black [&_svg]:text-black"
            onClick={() => navigate('/')}
          >
            <Icon name="arrow_back" className="h-4 w-4 mr-2 shrink-0 text-black" /> Retour à l'app
          </Button>
          <Button variant="ghost" className="w-full justify-start text-white hover:bg-white/10" onClick={signOut}>
            <Icon name="log_out" className="h-4 w-4 mr-2" /> Déconnexion
          </Button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <div className="h-14 border-b bg-white px-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500">Administration</span>
            <Icon name="chevron_right" className="h-4 w-4 text-slate-400" />
            <span className="text-sm font-semibold">{title}</span>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="outline">Vue admin</Badge>
            <span className="text-sm text-slate-600">{user?.email}</span>
          </div>
        </div>
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

