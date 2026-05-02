import { Icon } from '@/components/ui/icon';

import { NavLink } from '@/components/NavLink';
import { useAuth } from '@/hooks/useAuth';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import { useGlobalAssistant } from '@/contexts/GlobalAssistantContext';

const navItemClass = (collapsed: boolean) =>
  cn(
    'flex items-center rounded-lg text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-all duration-200',
    collapsed ? 'justify-center gap-0 px-0 py-2.5' : 'gap-3 px-3 py-2.5',
  );

export function AppSidebar() {
  const { t } = useTranslation();
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const { user, signOut } = useAuth();
  const { setOpen: openGlobalAssistant } = useGlobalAssistant();
  const [jobsOpen, setJobsOpen] = useState(true);

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <div className={cn('p-4 flex items-center gap-2.5 h-14', collapsed && 'justify-center px-3')}>
        <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shrink-0">
          <span className="text-white font-bold text-sm">🛡️</span>
        </div>
        {!collapsed && (
          <h1 className="text-lg font-extrabold text-sidebar-foreground tracking-tight">
            Conformi<span className="text-sidebar-primary">RH</span>
          </h1>
        )}
      </div>

      <SidebarContent className={cn('px-2.5 min-w-0', collapsed && 'px-0')}>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/40 text-[10px] uppercase tracking-wider">
            {t('nav.navigation')}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink
                    to="/"
                    end
                    className={navItemClass(collapsed)}
                    activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  >
                    <Icon name="home" className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="text-sm">{t('nav.dashboard')}</span>}
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <Collapsible open={jobsOpen} onOpenChange={setJobsOpen}>
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton className={cn(navItemClass(collapsed), 'w-full')}>
                      <Icon name="briefcase" className="h-4 w-4 shrink-0" />
                      {!collapsed && (
                        <>
                          <span className="text-sm flex-1 text-left">{t('nav.jobs')}</span>
                          <Icon
                            name="chevron_down"
                            className={`h-3 w-3 transition-transform ${jobsOpen ? 'rotate-180' : ''}`}
                          />
                        </>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  {!collapsed && (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton asChild>
                            <NavLink
                              to="/jobs/nouveau"
                              className="text-sidebar-foreground/60 hover:text-sidebar-accent-foreground text-sm py-1.5"
                              activeClassName="text-sidebar-primary font-medium"
                            >
                              {t('nav.new_job')}
                            </NavLink>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton asChild>
                            <NavLink
                              to="/jobs"
                              end
                              className="text-sidebar-foreground/60 hover:text-sidebar-accent-foreground text-sm py-1.5"
                              activeClassName="text-sidebar-primary font-medium"
                            >
                              {t('nav.all_jobs')}
                            </NavLink>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  )}
                </SidebarMenuItem>
              </Collapsible>

              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink
                    to="/entreprises"
                    className={navItemClass(collapsed)}
                    activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  >
                    <Icon name="apartment" className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="text-sm">{t('nav.my_companies')}</span>}
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink
                    to="/documents"
                    className={navItemClass(collapsed)}
                    activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  >
                    <Icon name="file_text" className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="text-sm">{t('nav.documents')}</span>}
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink
                    to="/conformite"
                    className={navItemClass(collapsed)}
                    activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  >
                    <Icon name="check_square" className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="text-sm">{t('nav.compliance')}</span>}
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink
                    to="/bibliotheque"
                    className={navItemClass(collapsed)}
                    activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  >
                    <Icon name="library" className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="text-sm">{t('nav.library')}</span>}
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink
                    to="/entreprise"
                    className={navItemClass(collapsed)}
                    activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  >
                    <Icon name="building2" className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="text-sm">{t('nav.my_company')}</span>}
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink
                    to="/parametres"
                    className={navItemClass(collapsed)}
                    activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  >
                    <Icon name="settings" className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="text-sm">{t('nav.settings')}</span>}
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter
        className={cn('p-3 border-t border-sidebar-border', collapsed && 'flex justify-center items-center')}
      >
        <div
          className={cn(
            'flex items-center gap-3',
            collapsed && 'flex-col gap-2 justify-center w-full',
          )}
        >
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-accent to-secondary flex items-center justify-center text-white text-sm font-bold shrink-0">
            {user?.email?.charAt(0).toUpperCase()}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs text-sidebar-foreground/60 truncate">{user?.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => openGlobalAssistant(true)}
            className={cn(
              'text-sidebar-foreground/50 hover:text-sidebar-primary transition-colors shrink-0 flex items-center gap-1.5',
              collapsed && 'justify-center',
            )}
            title={t('global_assistant.open')}
          >
            <Icon name="sparkles" className="h-4 w-4 shrink-0" />
            {!collapsed && (
              <span className="text-xs font-medium whitespace-nowrap">{t('global_assistant.menu_label')}</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className={cn(
              'text-sidebar-foreground/40 hover:text-sidebar-primary transition-colors',
              collapsed && 'flex justify-center',
            )}
            title={t('nav.logout')}
          >
            <Icon name="log_out" className="h-4 w-4" />
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
