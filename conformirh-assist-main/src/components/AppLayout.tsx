import { Icon } from '@/components/ui/icon';
import { ReactNode, useMemo } from 'react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { GlobalAssistantProvider } from '@/contexts/GlobalAssistantContext';
import { GlobalAssistantChat } from '@/components/GlobalAssistantChat';
import { AppSidebar } from './AppSidebar';
import { useLocation, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { CompanySelector } from '@/components/CompanySelector';
import { useTranslation } from 'react-i18next';

export function AppLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const location = useLocation();
  const title = useMemo(() => {
    const p = location.pathname;
    const map: Record<string, string> = {
      '/': 'nav.dashboard',
      '/dashboard': 'nav.dashboard',
      '/jobs': 'nav.all_jobs',
      '/entreprises': 'nav.my_companies',
      '/jobs/nouveau': 'nav.new_job',
      '/documents': 'nav.documents',
      '/entreprise': 'nav.my_company',
      '/conformite': 'nav.compliance',
      '/bibliotheque': 'app.library_route_title',
      '/parametres': 'nav.settings',
      '/settings': 'nav.settings',
      '/profile': 'nav.settings',
    };
    if (map[p]) return t(map[p]);
    if (p.startsWith('/jobs/') && p !== '/jobs/nouveau') return t('app.breadcrumb_job_detail');
    if (p.startsWith('/documents/')) return t('app.breadcrumb_doc_editor');
    return t('app.breadcrumb_default');
  }, [location.pathname, t]);

  return (
    <GlobalAssistantProvider>
      <SidebarProvider>
        <div className="min-h-screen flex w-full">
          <AppSidebar />
          <div className="flex-1 flex flex-col min-w-0">
            <header className="h-14 flex items-center justify-between border-b bg-card px-4 lg:px-6 shrink-0 sticky top-0 z-10 backdrop-blur-sm bg-card/95">
              <div className="flex items-center gap-3">
                <SidebarTrigger className="text-muted-foreground hover:text-foreground transition-colors" />
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <span className="hidden sm:inline">{t('app.brand')}</span>
                  <Icon name="chevron_right" className="h-3 w-3 hidden sm:block" />
                  <span className="text-foreground font-medium">{title}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <CompanySelector variant="header" />
                <Link to="/jobs/nouveau">
                  <Button
                    size="sm"
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-black gap-2 shadow-sm hover:shadow-md transition-all rounded-full px-4 h-9"
                  >
                    <Icon name="work" className="h-4 w-4 text-primary-foreground" />
                    <span className="hidden sm:inline">{t('nav.new_job')}</span>
                  </Button>
                </Link>
              </div>
            </header>
            <main className="flex-1 overflow-auto p-4 lg:p-6">{children}</main>
          </div>
        </div>
      </SidebarProvider>
      <GlobalAssistantChat />
    </GlobalAssistantProvider>
  );
}
