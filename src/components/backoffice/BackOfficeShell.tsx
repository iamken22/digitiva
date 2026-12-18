import React, { useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Building2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  FolderKanban,
  Globe,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PenSquare,
  Settings,
  Shield,
  Users,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { DigitivaLogo } from '../DigitivaLogo';
import { canAccess } from '../../lib/api';
import { getDict } from '../../i18n/translations';
import { OverviewView, AnalyticsView, ReportsView } from './OverviewAndAnalytics';
import { ContentManagementView, ProjectsManagementView, ServicesManagementView } from './WebsiteCmsModules';
import {
  ClientsManagementView,
  DocumentsManagementView,
  MessagesManagementView,
  TasksManagementView,
  TeamManagementView,
} from './OperationsModules';
import {
  FinanceManagementView,
  RolesPermissionsView,
  SettingsView,
  UsersManagementView,
} from './GovernanceModules';
import type { AuthUser, Locale, ModuleId } from '../../types/digitiva';

interface BackOfficeShellProps {
  user: AuthUser;
  logoUrl?: string | null;
  onChangeLocale: (locale: Locale) => void;
  onLogout: () => void;
  onBackToSite: () => void;
  onPublicDataChanged: () => void;
}

interface NavGroup {
  labelKey: 'insights' | 'website' | 'operations' | 'governance';
  items: Array<{ id: ModuleId; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    labelKey: 'insights',
    items: [
      { id: 'overview', icon: LayoutDashboard },
      { id: 'analytics', icon: BarChart3 },
      { id: 'reports', icon: FileText },
    ],
  },
  {
    labelKey: 'website',
    items: [
      { id: 'content', icon: PenSquare },
      { id: 'services', icon: Briefcase },
      { id: 'projects', icon: FolderKanban },
    ],
  },
  {
    labelKey: 'operations',
    items: [
      { id: 'clients', icon: Building2 },
      { id: 'tasks', icon: CheckSquare },
      { id: 'team', icon: UserCheck },
      { id: 'messages', icon: Mail },
      { id: 'documents', icon: FileText },
    ],
  },
  {
    labelKey: 'governance',
    items: [
      { id: 'finance', icon: Wallet },
      { id: 'users', icon: Users },
      { id: 'roles', icon: Shield },
      { id: 'settings', icon: Settings },
    ],
  },
];

export function BackOfficeShell({
  user,
  logoUrl = null,
  onChangeLocale,
  onLogout,
  onBackToSite,
  onPublicDataChanged,
}: BackOfficeShellProps) {
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const locale = user.preferredLocale || 'fr';
  const t = getDict(locale);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4000);
  }

  const canWrite = canAccess(user.permissions, activeModule, 'write');
  const canManage = canAccess(user.permissions, activeModule, 'manage');

  function renderSidebarContent(isMobile = false) {
    return (
      <div className="flex flex-col h-full bg-white border-r border-[#17251B]/10">
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#17251B]/10">
          <DigitivaLogo compact={!isMobile && sidebarCollapsed} logoUrl={logoUrl} />
          {!isMobile ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? t.admin.expandSidebar : t.admin.collapseSidebar}
              className="w-8 h-8 rounded-md border border-[#17251B]/12 flex items-center justify-center text-[#17251B]/70 hover:bg-[#F3F7F1] cursor-pointer"
            >
              {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label={t.navigation.closeMenu}
              className="w-9 h-9 rounded-md border border-[#17251B]/12 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav aria-label="Back Office Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => canAccess(user.permissions, item.id, 'read'));
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.labelKey}>
                {(isMobile || !sidebarCollapsed) && (
                  <p className="px-3 mb-2 text-[11px] font-medium text-[#17251B]/50">
                    {t.admin.groups[group.labelKey]}
                  </p>
                )}
                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active = activeModule === item.id;
                    const label = t.admin.modules[item.id];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveModule(item.id);
                          setMobileNavOpen(false);
                        }}
                        title={label}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#26733F] text-white'
                            : 'text-[#17251B]/80 hover:bg-[#F3F7F1] hover:text-[#17251B]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#F9CF00]' : 'text-[#26733F]'}`} />
                        {(isMobile || !sidebarCollapsed) && <span className="truncate">{label}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#17251B]/10 space-y-2">
          {(isMobile || !sidebarCollapsed) && (
            <div className="px-3 py-2 rounded-lg bg-[#F3F7F1]">
              <p className="text-xs font-medium text-[#17251B] truncate">{user.fullName}</p>
              <p className="text-[11px] text-[#26733F] truncate">{user.roleName}</p>
            </div>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[#17251B]/75 hover:bg-red-50 hover:text-red-800 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {(isMobile || !sidebarCollapsed) && <span>{t.common.signOut}</span>}
          </button>
        </div>
      </div>
    );
  }

  function renderActiveModule() {
    if (!canAccess(user.permissions, activeModule, 'read')) {
      return (
        <div className="bg-white border border-[#17251B]/12 rounded-xl p-8 text-sm text-[#17251B]/70">
          {t.admin.accessDenied}
        </div>
      );
    }

    switch (activeModule) {
      case 'overview':
        return <OverviewView locale={locale} onNavigate={setActiveModule} />;
      case 'analytics':
        return <AnalyticsView />;
      case 'reports':
        return <ReportsView />;
      case 'content':
        return (
          <ContentManagementView
            locale={locale}
            onPublicDataChanged={onPublicDataChanged}
            notify={notify}
            canWrite={canWrite}
            canManage={canManage}
          />
        );
      case 'services':
        return (
          <ServicesManagementView
            locale={locale}
            onPublicDataChanged={onPublicDataChanged}
            notify={notify}
            canWrite={canWrite}
            canManage={canManage}
          />
        );
      case 'projects':
        return (
          <ProjectsManagementView
            locale={locale}
            onPublicDataChanged={onPublicDataChanged}
            notify={notify}
            canWrite={canWrite}
            canManage={canManage}
          />
        );
      case 'clients':
        return <ClientsManagementView notify={notify} canWrite={canWrite} canManage={canManage} />;
      case 'tasks':
        return <TasksManagementView notify={notify} canWrite={canWrite} canManage={canManage} />;
      case 'team':
        return <TeamManagementView notify={notify} canWrite={canWrite} canManage={canManage} />;
      case 'messages':
        return <MessagesManagementView notify={notify} canWrite={canWrite} canManage={canManage} />;
      case 'documents':
        return <DocumentsManagementView notify={notify} canWrite={canWrite} canManage={canManage} />;
      case 'finance':
        return <FinanceManagementView notify={notify} canWrite={canWrite} canManage={canManage} />;
      case 'users':
        return <UsersManagementView notify={notify} canWrite={canWrite} canManage={canManage} />;
      case 'roles':
        return <RolesPermissionsView notify={notify} canWrite={canWrite} canManage={canManage} />;
      case 'settings':
        return (
          <SettingsView
            notify={notify}
            canWrite={canWrite}
            canManage={canManage}
            onPublicDataChanged={onPublicDataChanged}
          />
        );
    }
  }

  return (
    <div className="min-h-screen bg-[#F3F7F1] text-[#17251B] flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[264px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent(false)}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[272px] h-full">{renderSidebarContent(true)}</div>
          <div className="flex-1 bg-[#17251B]/50" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-[#17251B]/10 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={t.navigation.openMenu}
              className="lg:hidden w-10 h-10 rounded-lg border border-[#17251B]/15 flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#17251B]/55 hidden sm:inline">{t.common.backOfficeLabel}</span>
              <span className="text-[#17251B]/35 hidden sm:inline">/</span>
              <h1 className="font-bold text-[#17251B] truncate">{t.admin.modules[activeModule]}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Independent Back Office Interface Language Toggle */}
            <div
              className="inline-flex items-center rounded-lg border border-[#17251B]/15 bg-[#F3F7F1] p-0.5"
              role="group"
              aria-label={t.admin.languagePreference}
            >
              <span className="px-2 text-[#26733F]" aria-hidden="true">
                <Globe className="w-3.5 h-3.5" />
              </span>
              {(['fr', 'en'] as Locale[]).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => onChangeLocale(loc)}
                  aria-pressed={locale === loc}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold uppercase transition-colors cursor-pointer ${
                    locale === loc
                      ? 'bg-[#26733F] text-white'
                      : 'text-[#17251B]/75 hover:text-[#17251B]'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-2 min-h-[38px] px-4 py-1.5 rounded-lg border border-[#26733F]/30 bg-[#F3F7F1] text-xs font-medium text-[#26733F] hover:bg-[#26733F] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.common.viewPublicSite}
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {toast && (
          <div role="status" className="mx-4 sm:mx-8 mt-4 px-4 py-3 rounded-lg bg-[#17251B] text-white text-xs flex items-center justify-between">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast(null)} className="text-[#F9CF00] ml-4 cursor-pointer">
              {t.common.dismiss}
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">
          {renderActiveModule()}
        </main>
      </div>
    </div>
  );
}
