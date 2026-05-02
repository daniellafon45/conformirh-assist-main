import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '@/components/ui/icon';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useCompany } from '@/hooks/useCompany';
import { useCompanyJobDocStats } from '@/hooks/useCompanyJobDocStats';
import { toast } from 'sonner';

export function CompaniesPage() {
  const navigate = useNavigate();
  const { companies, activeCompanyId, setActiveCompany } = useCompany();
  const { data: statsByCompany = {}, isLoading: statsLoading } = useCompanyJobDocStats();

  const handleOpenAsActiveCompany = async (companyId: string) => {
    try {
      await setActiveCompany.mutateAsync(companyId);
      navigate('/parametres');
    } catch (err: any) {
      toast.error(err?.message || "Impossible d'activer l'entreprise");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Icon name="apartment" className="h-6 w-6 text-primary" />
            Mes entreprises
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Gérez vos entreprises et basculez le contexte actif.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {companies.map((c) => {
          const s = statsByCompany[c.id] ?? {
            jobs: 0,
            docsEmployee: 0,
            docsRH: 0,
            docsTotal: 0,
          };
          return (
            <Card key={c.id} className="border shadow-sm">
              <CardContent className="p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-lg font-black text-slate-900">{c.name}</p>
                    {activeCompanyId === c.id && (
                      <span className="text-[10px] px-2 py-1 rounded-full bg-primary/10 text-primary font-black uppercase">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {c.sector} · {c.company_size} emp. · {c.province}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {statsLoading ? '…' : `${s.jobs} jobs · ${s.docsEmployee} docs employés · ${s.docsRH} docs RH`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 justify-end">
                  <Button
                    variant={activeCompanyId === c.id ? 'default' : 'outline'}
                    className="h-10 min-w-[10rem] font-semibold"
                    onClick={() => handleOpenAsActiveCompany(c.id)}
                    disabled={setActiveCompany.isPending || activeCompanyId === c.id}
                  >
                    {setActiveCompany.isPending
                      ? 'Chargement…'
                      : activeCompanyId === c.id
                        ? 'Entreprise active'
                        : 'Activer'}
                  </Button>
                  <Link to="/entreprise">
                    <Button variant="outline" className="h-10 min-w-[5.5rem] font-semibold">
                      Gérer
                    </Button>
                  </Link>
                  <Link to="/bibliotheque">
                    <Button variant="outline" className="h-10 min-w-[7.5rem] font-semibold">
                      Bibliothèque
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
