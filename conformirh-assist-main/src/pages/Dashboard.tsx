import { Icon } from '@/components/ui/icon';
import { useCompany } from '@/hooks/useCompany';
import { useDocuments } from '@/hooks/useDocuments';
import { useJobs } from '@/hooks/useJobs';
import { useComplianceScore } from '@/hooks/useComplianceScore';
import { complianceItems } from '@/lib/document-types';
import {
  complianceGaugeColor,
  complianceStatusMessageFr,
  getRequiredComplianceDocTypes,
} from '@/lib/compliance-score';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

const SemiGauge = ({ value, neutral }: { value: number; neutral: boolean }) => {
  const strokeColor = complianceGaugeColor(value, neutral);

  return (
    <div className="relative w-12 h-7 flex flex-col items-center justify-end overflow-hidden">
      <svg className="w-full h-full transform translate-y-1" viewBox="0 0 100 60">
        <path
          d="M 10 50 A 40 40 0 0 1 90 50"
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 10 50 A 40 40 0 0 1 90 50"
          fill="none"
          stroke={strokeColor}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray="125.66"
          strokeDashoffset={125.66 - (125.66 * (value / 100))}
          style={{ transition: 'stroke-dashoffset 1s ease-out' }}
        />
      </svg>
    </div>
  );
};

export function DashboardPage() {
  const { activeCompany: company } = useCompany();
  const { documents } = useDocuments();
  const { jobs } = useJobs();
  const { data: compliance } = useComplianceScore();

  const compliancePercent = compliance?.score ?? 0;
  const neutralComplianceKpi =
    (compliance?.totalCompleteGeneratedDocs ?? 0) === 0 && compliancePercent === 0;

  const requiredDocTypes = getRequiredComplianceDocTypes(company ?? null);
  const completedMandatory = new Set(compliance?.completed ?? []);
  const prpItem = complianceItems.find((i) => i.id === 'prp-designe');
  const dashboardChecklistDocTypes = requiredDocTypes.slice(0, 4);

  const recentDocs = documents.filter(d => d.status === 'complete').slice(0, 5);
  const recentJobs = jobs.slice(0, 3);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Welcome header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            Bonjour{company?.hr_contact_name ? `, ${company.hr_contact_name}` : ''} 👋
          </h1>
          <p className="text-muted-foreground mt-0.5">{company?.name || 'Votre entreprise'} · {company?.sector}</p>
        </div>
        <Link to="/jobs/nouveau">
          <Button className="bg-primary hover:bg-primary/90 text-white gap-2 shadow-md hover:shadow-lg transition-all rounded-full h-11 px-6 font-black">
            <Icon name="work" className="h-5 w-5 text-white"/> Nouveau Job
          </Button>
        </Link>
      </div>

      {/* Stats cards — même hauteur (grille + h-full + zone sous-titre) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
        <Link to="/documents" className="block group h-full min-h-0">
          <Card className="border shadow-sm hover:shadow-md hover:border-primary/25 transition-all rounded-2xl cursor-pointer group-hover:-translate-y-0.5 duration-200 h-full flex flex-col">
            <CardContent className="p-5 flex flex-col flex-1">
              <div className="flex items-start justify-between gap-3 flex-1">
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">Documents (profil)</p>
                  <p className="text-3xl font-bold mt-1 text-slate-900">{documents.length}</p>
                  <div className="mt-1.5 min-h-[2.75rem]" aria-hidden />
                </div>
                <div className="p-3 rounded-2xl bg-secondary group-hover:bg-secondary/80 transition-colors shrink-0 self-start">
                  <Icon name="description" fill className="h-5 w-5 text-primary"/>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link to="/jobs" className="block group h-full min-h-0">
          <Card className="border shadow-sm hover:shadow-md hover:border-primary/25 transition-all rounded-2xl cursor-pointer group-hover:-translate-y-0.5 duration-200 h-full flex flex-col">
            <CardContent className="p-5 flex flex-col flex-1">
              <div className="flex items-start justify-between gap-3 flex-1">
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">Jobs (profil)</p>
                  <p className="text-3xl font-bold mt-1 text-slate-900">{jobs.length}</p>
                  <div className="mt-1.5 min-h-[2.75rem]" aria-hidden />
                </div>
                <div className="p-3 rounded-2xl bg-secondary group-hover:bg-secondary/80 transition-colors shrink-0 self-start">
                  <Icon name="work" fill className="h-5 w-5 text-primary"/>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link to="/conformite" className="block group h-full min-h-0">
          <Card
            className={`border shadow-sm hover:shadow-md transition-all rounded-2xl cursor-pointer group-hover:-translate-y-0.5 duration-200 h-full flex flex-col ${
              neutralComplianceKpi
                ? 'hover:border-slate-200'
                : compliancePercent === 100
                  ? 'hover:border-emerald-200'
                  : compliancePercent >= 75
                    ? 'hover:border-blue-200'
                    : compliancePercent >= 50
                      ? 'hover:border-amber-200'
                      : 'hover:border-red-200'
            }`}
          >
            <CardContent className="p-5 flex flex-col flex-1">
              <div className="flex items-start justify-between gap-3 flex-1">
                <div className="min-w-0 flex-1 pr-2">
                  <p className="text-sm text-muted-foreground">Conformité</p>
                  <p
                    className="text-3xl font-bold mt-1 tabular-nums"
                    style={{ color: neutralComplianceKpi ? '#6B7280' : undefined }}
                  >
                    {compliancePercent}%
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug line-clamp-2 min-h-[2.75rem]">
                    {complianceStatusMessageFr(compliancePercent, neutralComplianceKpi)}
                  </p>
                </div>
                <div
                  className={`p-2.5 rounded-2xl transition-all flex items-center justify-center shrink-0 self-start ${
                    neutralComplianceKpi
                      ? 'bg-slate-100/80 group-hover:bg-slate-100'
                      : compliancePercent === 100
                        ? 'bg-emerald-50/80 group-hover:bg-emerald-100'
                        : compliancePercent >= 75
                          ? 'bg-blue-50/80 group-hover:bg-blue-100'
                          : compliancePercent >= 50
                            ? 'bg-amber-50/80 group-hover:bg-amber-100'
                            : 'bg-red-50/80 group-hover:bg-red-100'
                  }`}
                >
                  <SemiGauge value={compliancePercent} neutral={neutralComplianceKpi} />
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Compliance status */}
        <Card className="border shadow-sm">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-lg">État de conformité</CardTitle>
            <Link to="/conformite">
              <Button variant="ghost" size="sm" className="text-xs gap-1 text-primary">
                Voir tout <Icon name="arrow_right" className="h-3 w-3"/>
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {dashboardChecklistDocTypes.map((typeId) => {
                const item = complianceItems.find((i) => i.id === typeId);
                if (!item) return null;
                const isDone = completedMandatory.has(typeId);
                return (
                  <div key={typeId} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40">
                    <div className="flex items-center gap-2.5">
                      {isDone ? (
                        <Icon name="check_circle" className="h-4 w-4 text-green-600 shrink-0"/>
                      ) : item.required ? (
                        <Icon name="error" className="h-4 w-4 text-red-600 shrink-0"/>
                      ) : (
                        <Icon name="warning" className="h-4 w-4 text-amber-600 shrink-0"/>
                      )}
                      <div>
                        <span className="text-sm font-medium">{item.label}</span>
                        <p className="text-[10px] text-muted-foreground">{item.law}</p>
                      </div>
                    </div>
                    {!isDone && (
                      <Link to="/jobs/nouveau">
                        <Button variant="outline" size="sm" className="text-[10px] h-7 px-2">Générer</Button>
                      </Link>
                    )}
                  </div>
                );
              })}
              {prpItem && (
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40">
                  <div className="flex items-center gap-2.5">
                    {company?.prp_responsible_name ? (
                      <Icon name="check_circle" className="h-4 w-4 text-green-600 shrink-0"/>
                    ) : (
                      <Icon name="error" className="h-4 w-4 text-red-600 shrink-0"/>
                    )}
                    <div>
                      <span className="text-sm font-medium">{prpItem.label}</span>
                      <p className="text-[10px] text-muted-foreground">{prpItem.law}</p>
                    </div>
                  </div>
                  {!company?.prp_responsible_name && (
                    <Link to="/entreprise">
                      <Button variant="outline" size="sm" className="text-[10px] h-7 px-2">Configurer</Button>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent jobs */}
        <Card className="border shadow-sm">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Jobs récents</CardTitle>
            <Link to="/jobs">
              <Button variant="ghost" size="sm" className="text-xs gap-1 text-primary">
                Voir tout <Icon name="arrow_right" className="h-3 w-3"/>
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentJobs.length === 0 ? (
              <div className="text-center py-8">
                <Icon name="briefcase" className="h-8 w-8 text-muted-foreground/20 mx-auto mb-2"/>
                <p className="text-sm text-muted-foreground">Aucun job créé</p>
                <Link to="/jobs/nouveau">
                  <Button size="sm" className="mt-3 bg-primary hover:bg-primary/90 text-primary-foreground gap-1">
                    <Icon name="plus" className="h-3.5 w-3.5"/> Premier job
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {recentJobs.map(job => (
                  <Link key={job.id} to={`/jobs/${job.id}`} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="h-7 w-7 rounded-lg bg-secondary/70 flex items-center justify-center">
                        <Icon
                          name={job.is_generic ? 'description' : 'person'}
                          className="h-4 w-4 text-primary"
                        />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{job.is_generic ? 'Job générique' : `${job.employee_first_name} ${job.employee_last_name}`}</p>
                        <p className="text-xs text-muted-foreground">{job.role_title || 'Poste non défini'}</p>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">{new Date(job.created_at).toLocaleDateString('fr-CA')}</span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent documents */}
      {recentDocs.length > 0 && (
        <Card className="border shadow-sm">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Documents récents</CardTitle>
            <Link to="/documents">
              <Button variant="ghost" size="sm" className="text-xs gap-1 text-primary">
                Voir tout <Icon name="arrow_right" className="h-3 w-3"/>
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              {recentDocs.map(doc => (
                <Link key={doc.id} to={`/documents/${doc.id}`} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100 group/doc">
                  <div className="flex items-center gap-3 text-slate-700 min-w-0 flex-1 mr-4">
                    <Icon name="description" className="h-4 w-4 text-primary shrink-0"/>
                    <span className="text-sm font-semibold truncate">
                      {doc.title || doc.document_type.replace(/_/g, ' ') || "Document sans titre"}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground font-medium shrink-0">
                    {new Date(doc.updated_at).toLocaleDateString('fr-CA')}
                  </span>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
