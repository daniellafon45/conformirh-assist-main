import { useCompany } from '@/hooks/useCompany';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export type CompanySelectorVariant = 'header' | 'settings';

type CompanySelectorProps = {
  variant?: CompanySelectorVariant;
  className?: string;
};

export function CompanySelector({ variant = 'header', className }: CompanySelectorProps) {
  const { t } = useTranslation();
  const { companies, activeCompanyId, setActiveCompany, isLoading } = useCompany();

  if (isLoading) {
    return (
      <div className={cn('text-sm text-muted-foreground', className)}>
        {t('protected.loading')}
      </div>
    );
  }

  if (companies.length === 0) {
    if (variant === 'header') return null;
    return (
      <div className={cn('text-sm text-muted-foreground', className)}>
        {t('settings.no_companies', { defaultValue: 'Aucune entreprise' })}
      </div>
    );
  }

  const value = activeCompanyId || companies[0]?.id;

  if (companies.length === 1) {
    return (
      <div
        className={cn(
          'text-sm font-semibold text-foreground truncate',
          variant === 'header' && 'max-w-[220px]',
          className
        )}
        title={companies[0].name}
      >
        {companies[0].name}
      </div>
    );
  }

  return (
    <Select
      key={value}
      value={value}
      disabled={setActiveCompany.isPending}
      onValueChange={async (v) => {
        try {
          await setActiveCompany.mutateAsync(v);
        } catch (e: unknown) {
          const msg = e instanceof Error ? e.message : String(e);
          toast.error(msg || t('common.error'));
        }
      }}
    >
      <SelectTrigger
        className={cn(
          variant === 'header' && 'h-9 min-w-[190px] rounded-xl text-xs font-bold',
          variant === 'settings' && 'w-full md:w-[360px]',
          className
        )}
      >
        <SelectValue placeholder={t('app.active_company_placeholder')} />
      </SelectTrigger>
      <SelectContent>
        {companies.map((c) => (
          <SelectItem key={c.id} value={c.id}>
            {c.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
