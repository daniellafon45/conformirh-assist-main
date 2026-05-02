import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard-kpis'],
    refetchInterval: 60000,
    queryFn: async () => {
      const [profiles, companies, jobs, docs, docsByType, sizes, recentJobs] = await Promise.all([
        supabase.from('profiles').select('id, created_at, updated_at'),
        supabase.from('companies').select('id, company_size, created_at'),
        supabase.from('jobs').select('id, created_at, status, company_id'),
        supabase.from('job_documents').select('id, created_at, status, document_type'),
        supabase.from('job_documents').select('document_type'),
        supabase.from('companies').select('company_size'),
        supabase.from('jobs').select('id, company_id, created_at, status').order('created_at', { ascending: false }).limit(20),
      ]);

      const now = Date.now();
      const weekAgo = now - 7 * 24 * 3600 * 1000;
      const monthAgo = now - 30 * 24 * 3600 * 1000;

      const users = profiles.data || [];
      const usersWeek = users.filter((u: any) => new Date(u.created_at).getTime() >= weekAgo).length;
      const users30 = users.filter((u: any) => new Date(u.updated_at || u.created_at).getTime() >= monthAgo).length;
      const retention = users.length ? Math.round((users30 / users.length) * 100) : 0;

      const jobsRows = jobs.data || [];
      const jobsWeek = jobsRows.filter((j: any) => new Date(j.created_at).getTime() >= weekAgo).length;
      const docsRows = docs.data || [];
      const docsWeek = docsRows.filter((d: any) => new Date(d.created_at).getTime() >= weekAgo).length;
      const docsComplete = docsRows.filter((d: any) => d.status === 'complete').length;
      const avgDocsPerJob = jobsRows.length ? (docsRows.length / jobsRows.length).toFixed(2) : '0';

      const byTypeMap = new Map<string, number>();
      for (const d of docsByType.data || []) {
        const t = (d as any).document_type || 'autre';
        byTypeMap.set(t, (byTypeMap.get(t) || 0) + 1);
      }
      const topType = [...byTypeMap.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

      const sizeMap = new Map<string, number>();
      for (const c of sizes.data || []) {
        const s = (c as any).company_size || 'n/a';
        sizeMap.set(s, (sizeMap.get(s) || 0) + 1);
      }

      return {
        usersTotal: users.length,
        usersWeek,
        users30,
        retention,
        companiesTotal: (companies.data || []).length,
        jobsTotal: jobsRows.length,
        jobsWeek,
        avgDocsPerJob,
        docsTotal: docsRows.length,
        docsWeek,
        docsComplete,
        topType,
        complianceScore: docsRows.length ? Math.round((docsComplete / docsRows.length) * 100) : 0,
        sizes: [...sizeMap.entries()],
        recentJobs: recentJobs.data || [],
      };
    },
  });

  if (isLoading || !data) return <div>Chargement du dashboard admin...</div>;

  const cards = [
    ['Total users', data.usersTotal],
    ['Nouveaux cette semaine', data.usersWeek],
    ['Actifs 30j', data.users30],
    ['Taux rétention', `${data.retention}%`],
    ['Total entreprises', data.companiesTotal],
    ['Jobs créés', data.jobsTotal],
    ['Jobs cette semaine', data.jobsWeek],
    ['Moy. docs / job', data.avgDocsPerJob],
    ['Total docs', data.docsTotal],
    ['Docs cette semaine', data.docsWeek],
    ['Type le plus généré', data.topType],
    ['Score conformité moyen', `${data.complianceScore}%`],
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {cards.map(([label, value]) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-slate-500">{label}</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-black">{String(value)}</CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Répartition par taille d'entreprise</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {data.sizes.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between text-sm">
                <span>{k}</span><span className="font-bold">{v}</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Derniers jobs (20)</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {data.recentJobs.map((j: any) => (
              <div key={j.id} className="text-sm flex items-center justify-between">
                <span className="truncate">{j.company_id}</span>
                <span>{new Date(j.created_at).toLocaleDateString('fr-CA')}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

