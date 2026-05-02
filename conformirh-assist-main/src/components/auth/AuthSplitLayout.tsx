import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

/** Panneau gauche identique à la page de connexion — droite : contenu (formulaires). */
export function AuthSplitLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-background font-sans">
      <div className="hidden lg:flex flex-col flex-1 bg-primary relative overflow-hidden items-center justify-center p-12">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-96 h-96 bg-black/10 rounded-full blur-3xl" />

        <div className="relative w-full max-w-sm aspect-square mb-12">
          <div className="absolute inset-0 bg-white rounded-3xl shadow-2xl p-6 flex flex-col items-center justify-center text-center transform shadow-black/20">
            <div className="w-20 h-20 rounded-full bg-blue-100 mb-4 overflow-hidden border-4 border-white shadow-md">
              <img src="https://i.pravatar.cc/150?img=47" alt="" className="w-full h-full object-cover" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">Sarah Tremblay</h3>
            <p className="text-sm text-slate-500 mb-6">sarah.rh@entreprise.com</p>
            <Button className="w-full bg-primary hover:bg-primary/90 rounded-full h-12 shadow-lg shadow-primary/30">
              <Icon name="add" className="w-5 h-5 mr-2" /> Rapide & Conforme
            </Button>
          </div>

          <div className="absolute top-1/2 -ml-16 transform -translate-y-1/2 bg-white rounded-2xl shadow-xl p-4 w-40 shadow-black/10 transition-transform hover:-translate-y-2">
            <p className="text-xs text-slate-500 font-medium mb-1">Documents</p>
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-bold text-slate-800">1,534</span>
              <span className="text-xs text-green-500 font-bold">+ 7%</span>
            </div>
            <div className="mt-3 flex items-end gap-1 h-8 opacity-60">
              <div className="w-full bg-green-200 rounded-t-sm h-3" />
              <div className="w-full bg-green-200 rounded-t-sm h-5" />
              <div className="w-full bg-green-200 rounded-t-sm h-4" />
              <div className="w-full bg-primary rounded-t-sm h-full" />
              <div className="w-full bg-green-200 rounded-t-sm h-6" />
              <div className="w-full bg-green-200 rounded-t-sm h-7" />
            </div>
          </div>

          <div className="absolute top-8 -mr-12 right-0 bg-white rounded-2xl shadow-xl p-4 w-48 shadow-black/10">
            <p className="text-xs text-slate-500 font-medium mb-1">Total Utilisateurs</p>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-lg font-bold text-slate-800">4,234</span>
              <span className="text-xs text-green-500 font-bold">+ 19%</span>
            </div>
            <div className="flex items-end gap-1.5 h-6 opacity-80">
              <div className="w-1.5 bg-green-500 rounded-full h-3" />
              <div className="w-1.5 bg-green-300 rounded-full h-4" />
              <div className="w-1.5 bg-green-500 rounded-full h-full" />
              <div className="w-1.5 bg-slate-200 rounded-full h-2" />
              <div className="w-1.5 bg-green-400 rounded-full h-5" />
            </div>
          </div>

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
            Générez des documents RH précis, adaptez-les automatiquement aux lois du Québec et gérez la conformité de
            votre équipe en toute simplicité.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 lg:p-12 bg-background">{children}</div>
    </div>
  );
}
