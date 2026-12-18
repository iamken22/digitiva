import { useCallback, useEffect, useState } from 'react';
import { FrontOffice } from './components/FrontOffice';
import { BackOfficeAuth } from './components/BackOfficeAuth';
import { BackOfficeShell } from './components/backoffice/BackOfficeShell';
import { apiRequest, setAuthToken } from './lib/api';
import type { AuthUser, Locale, ProjectItem, PublicSiteData } from './types/digitiva';

interface ParsedRoute {
  view: 'front' | 'admin';
  locale: Locale;
  subpath: string;
  projectSlug: string | null;
}

function parsePathname(pathname: string): ParsedRoute {
  if (pathname.startsWith('/admin')) {
    return { view: 'admin', locale: 'fr', subpath: '/admin', projectSlug: null };
  }

  const parts = pathname.split('/').filter(Boolean);
  let locale: Locale = 'fr';
  let rest = parts;

  if (parts[0] === 'en' || parts[0] === 'fr') {
    locale = parts[0];
    rest = parts.slice(1);
  }

  const section = rest[0] || '';
  const slug = rest[1] || null;
  const subpath = rest.length > 0 ? `/${rest.join('/')}` : '';

  return {
    view: 'front',
    locale,
    subpath,
    projectSlug: (section === 'realisations' || section === 'projects') && slug ? slug : null,
  };
}

function resolveEquivalentPath(
  currentRoute: ParsedRoute,
  targetLocale: Locale,
  activeProject: ProjectItem | null
): string {
  const parts = currentRoute.subpath.split('/').filter(Boolean);
  if (parts.length === 0) return `/${targetLocale}`;

  const first = parts[0];
  if (first === 'services') return `/${targetLocale}/services`;
  if (first === 'contact') return `/${targetLocale}/contact`;

  if (first === 'realisations' || first === 'projects') {
    const base = targetLocale === 'fr' ? `/${targetLocale}/realisations` : `/${targetLocale}/projects`;
    if (parts.length === 1) return base;

    // Dynamic project detail slug resolution
    const translatedSlug = activeProject?.alternateSlugs?.[targetLocale];
    if (translatedSlug) {
      return `${base}/${translatedSlug}`;
    }
    // Fallback safely to target language homepage if translation is unavailable
    return `/${targetLocale}`;
  }

  return `/${targetLocale}`;
}

function scrollToRouteSection(subpath: string) {
  const first = subpath.split('/').filter(Boolean)[0] || '';
  const targetId =
    first === 'services'
      ? 'services'
      : first === 'realisations' || first === 'projects'
        ? 'our-projects'
        : first === 'contact'
          ? 'contact'
          : null;

  if (!targetId) return;
  requestAnimationFrame(() => {
    const el = document.getElementById(targetId);
    el?.scrollIntoView({ behavior: 'smooth' });
  });
}

export default function App() {
  const [route, setRoute] = useState<ParsedRoute>(() => {
    const parsed = parsePathname(window.location.pathname);
    // Normalize root "/" to default French "/fr" URL prefix
    if (parsed.view === 'front' && window.location.pathname === '/') {
      window.history.replaceState({}, '', '/fr');
    }
    return parsed;
  });

  const [publicData, setPublicData] = useState<PublicSiteData | null>(null);
  const [publicLoading, setPublicLoading] = useState(true);
  const [publicError, setPublicError] = useState<string | null>(null);

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    initialized: boolean;
    requiresSetupCode: boolean;
    logoUrl: string | null;
  }>({
    initialized: true,
    requiresSetupCode: false,
    logoUrl: null,
  });
  const [authStatusLoaded, setAuthStatusLoaded] = useState(false);

  const loadPublicSite = useCallback(async (locale: Locale) => {
    setPublicLoading(true);
    setPublicError(null);
    try {
      const data = await apiRequest<PublicSiteData>(`/api/public/site?locale=${locale}`);
      setPublicData(data);
    } catch (err) {
      setPublicError(err instanceof Error ? err.message : 'Unable to load public website.');
    } finally {
      setPublicLoading(false);
    }
  }, []);

  const loadAuthStatus = useCallback(async () => {
    try {
      const status = await apiRequest<{
        initialized: boolean;
        requiresSetupCode: boolean;
        logoUrl?: string | null;
      }>('/api/auth/status');
      setAuthStatus({
        initialized: status.initialized,
        requiresSetupCode: status.requiresSetupCode,
        logoUrl: status.logoUrl ?? null,
      });
    } finally {
      setAuthStatusLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (route.view === 'front') {
      loadPublicSite(route.locale);
    }
  }, [route.view, route.locale, loadPublicSite]);

  useEffect(() => {
    loadAuthStatus();
  }, [loadAuthStatus]);

  // Keep <html lang> and SEO meta tags synced with active public locale
  useEffect(() => {
    if (route.view === 'front') {
      document.documentElement.lang = route.locale;
      if (publicData?.content?.seoTitle) {
        document.title = publicData.content.seoTitle;
      }
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc && publicData?.content?.seoDescription) {
        metaDesc.setAttribute('content', publicData.content.seoDescription);
      }
    } else if (authUser) {
      document.documentElement.lang = authUser.preferredLocale;
    }
  }, [route.view, route.locale, publicData, authUser]);

  // Scroll to target section when opening a direct localized section URL
  useEffect(() => {
    if (route.view === 'front' && !publicLoading && publicData && route.subpath && !route.projectSlug) {
      scrollToRouteSection(route.subpath);
    }
  }, [route.view, route.subpath, route.projectSlug, publicLoading, publicData]);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parsePathname(window.location.pathname);
      setRoute(parsed);
      if (parsed.view === 'front') {
        scrollToRouteSection(parsed.subpath);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigatePublic(path: string, sectionId?: string) {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    const parsed = parsePathname(path);
    setRoute(parsed);
    if (sectionId) {
      requestAnimationFrame(() => {
        const el = document.getElementById(sectionId);
        el?.scrollIntoView({ behavior: 'smooth' });
      });
    } else {
      scrollToRouteSection(parsed.subpath);
    }
  }

  function handleSelectProjectSlug(slug: string | null) {
    const base = route.locale === 'fr' ? '/fr/realisations' : '/en/projects';
    const nextPath = slug ? `${base}/${slug}` : `/${route.locale}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(parsePathname(nextPath));
  }

  function getSwitchLanguageHref(activeProject: ProjectItem | null): string {
    const targetLocale: Locale = route.locale === 'fr' ? 'en' : 'fr';
    return resolveEquivalentPath(route, targetLocale, activeProject);
  }

  function handleSwitchLanguage(activeProject: ProjectItem | null) {
    const nextPath = getSwitchLanguageHref(activeProject);
    window.history.pushState({}, '', nextPath);
    setRoute(parsePathname(nextPath));
  }

  function openBackOffice() {
    window.history.pushState({}, '', '/admin');
    setRoute(parsePathname('/admin'));
    loadAuthStatus();
  }

  function backToPublicSite() {
    const targetPath = '/fr';
    window.history.pushState({}, '', targetPath);
    setRoute(parsePathname(targetPath));
  }

  async function handleLogout() {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    setAuthToken(null);
    setAuthUser(null);
    loadAuthStatus();
  }

  async function handleChangeAdminLocale(nextLocale: Locale) {
    if (!authUser) return;
    setAuthUser({ ...authUser, preferredLocale: nextLocale });
    try {
      await apiRequest('/api/auth/locale', {
        method: 'PUT',
        body: JSON.stringify({ locale: nextLocale }),
      });
    } catch {
      // keep optimistic UI if transient error
    }
  }

  if (route.view === 'admin') {
    if (!authUser) {
      if (!authStatusLoaded) {
        return <div className="min-h-screen bg-[#F3F7F1]" />;
      }
      return (
        <BackOfficeAuth
          initialized={authStatus.initialized}
          requiresSetupCode={authStatus.requiresSetupCode}
          logoUrl={authStatus.logoUrl}
          initialLocale="fr"
          onAuthenticated={(user) => {
            setAuthUser(user);
            setAuthStatus((prev) => ({ ...prev, initialized: true }));
          }}
          onBackToSite={backToPublicSite}
        />
      );
    }

    return (
      <BackOfficeShell
        user={authUser}
        logoUrl={authStatus.logoUrl}
        onChangeLocale={handleChangeAdminLocale}
        onLogout={handleLogout}
        onBackToSite={backToPublicSite}
        onPublicDataChanged={() => {
          loadPublicSite(route.locale);
          loadAuthStatus();
        }}
      />
    );
  }

  return (
    <FrontOffice
      locale={route.locale}
      currentPath={window.location.pathname}
      data={publicData}
      loading={publicLoading}
      error={publicError}
      activeProjectSlug={route.projectSlug}
      onSelectProjectSlug={handleSelectProjectSlug}
      onNavigatePath={navigatePublic}
      onSwitchLanguage={handleSwitchLanguage}
      getSwitchLanguageHref={getSwitchLanguageHref}
      onOpenBackOffice={openBackOffice}
    />
  );
}
