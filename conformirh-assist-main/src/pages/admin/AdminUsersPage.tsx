import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

type ProfileListRow = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  updated_at: string | null;
};

type IdRow = { id: string; user_id: string };

export function AdminUsersPage() {
  const [q, setQ] = useState('');
  const { data = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const [profiles, companies, jobs, docs] = await Promise.all([
        supabase.from('profiles').select('id, first_name, last_name, updated_at'),
        supabase.from('companies').select('id, user_id'),
        supabase.from('jobs').select('id, user_id, created_at'),
        supabase.from('job_documents').select('id, user_id'),
      ]);
      const profileRows = (profiles.data ?? []) as ProfileListRow[];
      const companyRows = (companies.data ?? []) as IdRow[];
      const jobRows = (jobs.data ?? []) as IdRow[];
      const docRows = (docs.data ?? []) as IdRow[];
      return profileRows.map((p) => {
        const c = companyRows.filter((x) => x.user_id === p.id).length;
        const j = jobRows.filter((x) => x.user_id === p.id).length;
        const d = docRows.filter((x) => x.user_id === p.id).length;
        return { ...p, companies: c, jobs: j, docs: d };
      });
    },
  });

  type AdminUserRow = ProfileListRow & { companies: number; jobs: number; docs: number };

  const filtered = useMemo(() => {
    const s = q.toLowerCase();
    return (data as AdminUserRow[]).filter(
      (u) =>
        `${u.first_name ?? ''} ${u.last_name ?? ''}`.toLowerCase().includes(s) || (u.id ?? '').includes(s),
    );
  }, [data, q]);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Utilisateurs</CardTitle>
        <Input placeholder="Rechercher..." value={q} onChange={(e) => setQ(e.target.value)} className="w-72" />
      </CardHeader>
      <CardContent className="space-y-2">
        {filtered.map((u) => (
          <div key={u.id} className="border rounded-lg p-3 grid grid-cols-1 md:grid-cols-6 gap-2 text-sm">
            <div className="font-semibold">
              {u.first_name ?? '-'} {u.last_name ?? ''}
            </div>
            <div>{u.companies} entreprises</div>
            <div>{u.jobs} jobs</div>
            <div>{u.docs} docs</div>
            <div>{u.updated_at ? new Date(u.updated_at).toLocaleDateString('fr-CA') : '—'}</div>
            <div className="text-slate-500 truncate">{u.id}</div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
