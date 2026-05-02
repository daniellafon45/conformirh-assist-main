import { Icon } from '@/components/ui/icon';
import { useCompany } from '@/hooks/useCompany';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useCompanyJobDocStats } from '@/hooks/useCompanyJobDocStats';
import { toast } from 'sonner';
import { useEffect, useState } from 'react';


const sectors = [
  'Construction', 'Manufacture', 'Commerce de détail',
  'Services professionnels', 'Santé et services sociaux',
  'Technologies', 'Transport et logistique',
  'Alimentation et restauration', 'Autre',
];

const companySizes = [
  { value: '1-5', label: '1-5 employés' },
  { value: '6-9', label: '6-9 employés' },
  { value: '10-19', label: '10-19 employés' },
  { value: '20-49', label: '20-49 employés' },
  { value: '50-99', label: '50-99 employés' },
  { value: '100+', label: '100+ employés' },
];

export function CompanyProfilePage() {
  const { activeCompany: company, activeCompanyId, updateCompany } = useCompany();
  const { data: statsByCompany = {} } = useCompanyJobDocStats();
  const stats = activeCompanyId ? statsByCompany[activeCompanyId] : null;
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: company?.name || '',
    sector: company?.sector || '',
    province: company?.province || 'Québec',
    address: company?.address || '',
    website_url: company?.website_url || '',
    company_neq: company?.company_neq || '',
    company_tvq: company?.company_tvq || '',
    company_tps: company?.company_tps || '',
    company_size: company?.company_size || '1-5',
    legal_jurisdiction: company?.legal_jurisdiction || 'provincial_qc',
    has_union: company?.has_union || false,
    has_collective_agreement: company?.has_collective_agreement || false,
    multi_province: company?.multi_province || false,
    prp_responsible_name: company?.prp_responsible_name || '',
    prp_responsible_title: company?.prp_responsible_title || '',
    prp_responsible_email: company?.prp_responsible_email || '',
    prp_is_delegate: company?.prp_is_delegate || false,
    hr_contact_name: company?.hr_contact_name || '',
    hr_contact_title: company?.hr_contact_title || '',
    hr_contact_email: company?.hr_contact_email || '',
  });

  useEffect(() => {
    if (!company) return;
    setForm({
      name: company.name || '',
      sector: company.sector || '',
      province: company.province || 'Québec',
      address: company.address || '',
      website_url: company.website_url || '',
      company_neq: company.company_neq || '',
      company_tvq: company.company_tvq || '',
      company_tps: company.company_tps || '',
      company_size: company.company_size || '1-5',
      legal_jurisdiction: company.legal_jurisdiction || 'provincial_qc',
      has_union: company.has_union || false,
      has_collective_agreement: company.has_collective_agreement || false,
      multi_province: company.multi_province || false,
      prp_responsible_name: company.prp_responsible_name || '',
      prp_responsible_title: company.prp_responsible_title || '',
      prp_responsible_email: company.prp_responsible_email || '',
      prp_is_delegate: company.prp_is_delegate || false,
      hr_contact_name: company.hr_contact_name || '',
      hr_contact_title: company.hr_contact_title || '',
      hr_contact_email: company.hr_contact_email || '',
    });
  }, [company?.id, company?.name, company?.updated_at]);

  const update = (key: string, value: any) => setForm(prev => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateCompany.mutateAsync(form as any);
      toast.success('Profil mis à jour !');
    } catch (err: any) {
      toast.error(err.message || 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
          <Icon name="building2" className="h-6 w-6 text-primary"/> Mon Entreprise
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Gérez votre profil d'entreprise</p>
      </div>
      <Button onClick={handleSave} disabled={saving} className="bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5">
        {saving ? <Icon name="loader2" className="h-4 w-4 animate-spin"/> : <Icon name="save" className="h-4 w-4"/>}
        Sauvegarder
      </Button>
      </div>

      <Card className="border shadow-sm">
        <CardContent className="pt-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="rounded-xl border p-3 bg-slate-50/50">
              <p className="text-[10px] uppercase font-black text-slate-500">Taille déclarée</p>
              <p className="text-sm font-bold text-slate-900 mt-1">{form.company_size} employés</p>
            </div>
            <div className="rounded-xl border p-3 bg-slate-50/50">
              <p className="text-[10px] uppercase font-black text-slate-500">Jobs</p>
              <p className="text-sm font-bold text-slate-900 mt-1">{stats?.jobs ?? 0}</p>
            </div>
            <div className="rounded-xl border p-3 bg-slate-50/50">
              <p className="text-[10px] uppercase font-black text-slate-500">Docs employés</p>
              <p className="text-sm font-bold text-slate-900 mt-1">{stats?.docsEmployee ?? 0}</p>
            </div>
            <div className="rounded-xl border p-3 bg-slate-50/50">
              <p className="text-[10px] uppercase font-black text-slate-500">Docs RH</p>
              <p className="text-sm font-bold text-slate-900 mt-1">{stats?.docsRH ?? 0}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Company Info */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
          <Icon name="building2" className="h-5 w-5 text-primary"/> Informations générales
        </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Nom de l'entreprise</Label>
              <Input value={form.name} onChange={e => update('name', e.target.value)} className="h-10 mt-1" />
            </div>
            <div>
              <Label>Secteur</Label>
              <Select value={form.sector} onValueChange={v => update('sector', v)}>
                <SelectTrigger className="h-10 mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{sectors.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Taille</Label>
              <Select value={form.company_size} onValueChange={v => update('company_size', v)}>
                <SelectTrigger className="h-10 mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{companySizes.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Compétence légale</Label>
              <Select value={form.legal_jurisdiction} onValueChange={v => update('legal_jurisdiction', v)}>
                <SelectTrigger className="h-10 mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="provincial_qc">Provinciale QC</SelectItem>
                  <SelectItem value="federal_ca">Fédérale CA</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Adresse</Label>
            <Input value={form.address} onChange={e => update('address', e.target.value)} className="h-10 mt-1" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Site web</Label>
              <Input value={form.website_url} onChange={e => update('website_url', e.target.value)} className="h-10 mt-1" />
            </div>
            <div>
              <Label>Numéro d'entreprise (NEQ)</Label>
              <Input value={form.company_neq} onChange={e => update('company_neq', e.target.value)} className="h-10 mt-1" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>TVQ</Label>
              <Input value={form.company_tvq} onChange={e => update('company_tvq', e.target.value)} className="h-10 mt-1" />
            </div>
            <div>
              <Label>TPS</Label>
              <Input value={form.company_tps} onChange={e => update('company_tps', e.target.value)} className="h-10 mt-1" />
            </div>
          </div>
          <div className="flex gap-6">
            <div className="flex items-center gap-2">
              <Switch checked={form.has_union} onCheckedChange={v => update('has_union', v)} />
              <Label>Syndicat</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.multi_province} onCheckedChange={v => update('multi_province', v)} />
              <Label>Multi-province</Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* PRP */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
          <Icon name="shield" className="h-5 w-5 text-primary"/> Responsable PRP (Loi 25)
        </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Nom</Label>
              <Input value={form.prp_responsible_name} onChange={e => update('prp_responsible_name', e.target.value)} className="h-10 mt-1" />
            </div>
            <div>
              <Label>Titre</Label>
              <Input value={form.prp_responsible_title} onChange={e => update('prp_responsible_title', e.target.value)} className="h-10 mt-1" />
            </div>
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" value={form.prp_responsible_email} onChange={e => update('prp_responsible_email', e.target.value)} className="h-10 mt-1" />
          </div>
        </CardContent>
      </Card>

      {/* HR Contact */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
          <Icon name="mail" className="h-5 w-5 text-primary"/> Contact RH
        </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Nom</Label>
              <Input value={form.hr_contact_name} onChange={e => update('hr_contact_name', e.target.value)} className="h-10 mt-1" />
            </div>
            <div>
              <Label>Titre</Label>
              <Input value={form.hr_contact_title} onChange={e => update('hr_contact_title', e.target.value)} className="h-10 mt-1" />
            </div>
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" value={form.hr_contact_email} onChange={e => update('hr_contact_email', e.target.value)} className="h-10 mt-1" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
