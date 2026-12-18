import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  Mail,
  MapPin,
  Menu,
  Phone,
  X,
} from 'lucide-react';
import { DigitivaLogo } from './DigitivaLogo';
import { apiRequest } from '../lib/api';
import { getDict } from '../i18n/translations';
import type { Locale, ProjectItem, PublicSiteData } from '../types/digitiva';

interface FrontOfficeProps {
  locale: Locale;
  currentPath: string;
  data: PublicSiteData | null;
  loading: boolean;
  error: string | null;
  activeProjectSlug: string | null;
  onSelectProjectSlug: (slug: string | null) => void;
  onNavigatePath: (path: string, hash?: string) => void;
  onSwitchLanguage: (activeProject: ProjectItem | null) => void;
  getSwitchLanguageHref: (activeProject: ProjectItem | null) => string;
  onOpenBackOffice: () => void;
}

export function FrontOffice({
  locale,
  data,
  loading,
  error,
  activeProjectSlug,
  onSelectProjectSlug,
  onNavigatePath,
  onSwitchLanguage,
  getSwitchLanguageHref,
  onOpenBackOffice,
}: FrontOfficeProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedServiceFilter, setSelectedServiceFilter] = useState<string>('all');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const t = getDict(locale);
  const content = data?.content;
  const services = data?.services ?? [];
  const projects = data?.projects ?? [];

  const activeProject = useMemo(() => {
    if (!activeProjectSlug) return null;
    return projects.find((p) => p.slug === activeProjectSlug) || null;
  }, [projects, activeProjectSlug]);

  // Reset filter when locale changes if needed
  useEffect(() => {
    setSubmitError(null);
    setSubmitSuccess(null);
  }, [locale]);

  const filteredProjects = useMemo(() => {
    if (selectedServiceFilter === 'all') return projects;
    return projects.filter((p) => String(p.serviceId) === selectedServiceFilter);
  }, [projects, selectedServiceFilter]);

  async function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setSubmitError(t.validation.fullNameRequired);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setSubmitError(t.validation.emailInvalid);
      return;
    }
    if (trimmedSubject.length < 3) {
      setSubmitError(t.validation.subjectRequired);
      return;
    }
    if (trimmedMessage.length < 10) {
      setSubmitError(t.validation.messageMinLength);
      return;
    }

    setSubmitting(true);
    try {
      const resp = await apiRequest<{ message: string }>('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({
          locale,
          fullName: trimmedName,
          email: trimmedEmail,
          subject: trimmedSubject,
          message: trimmedMessage,
        }),
      });
      setSubmitSuccess(resp.message);
      setFullName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : t.validation.submitErrorFallback);
    } finally {
      setSubmitting(false);
    }
  }

  function handleNavClick(e: React.MouseEvent<HTMLAnchorElement>, path: string, sectionId: string) {
    e.preventDefault();
    onNavigatePath(path, sectionId);
    setMobileMenuOpen(false);
  }

  function handleLanguageLinkClick(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    onSwitchLanguage(activeProject);
    setMobileMenuOpen(false);
  }

  const switchHref = getSwitchLanguageHref(activeProject);
  const homeHref = `/${locale}`;
  const servicesHref = `/${locale}/services`;
  const projectsHref = locale === 'fr' ? '/fr/realisations' : '/en/projects';
  const contactHref = `/${locale}/contact`;

  if (loading && !content) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <header className="h-20 border-b border-[#17251B]/10 px-6 lg:px-12 flex items-center justify-between max-w-[1200px] w-full mx-auto">
          <DigitivaLogo />
          <div className="h-9 w-36 bg-[#F3F7F1] rounded-md animate-pulse" />
        </header>
        <div className="max-w-[1200px] w-full mx-auto px-6 py-24 space-y-6">
          <div className="h-14 w-3/4 bg-[#F3F7F1] rounded-md animate-pulse" />
          <div className="h-6 w-1/2 bg-[#F3F7F1] rounded-md animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="min-h-screen bg-[#F3F7F1] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#17251B]/15 rounded-xl p-8 text-center">
          <DigitivaLogo />
          <h1 className="mt-6 text-2xl font-bold text-[#17251B]">{t.common.loadErrorTitle}</h1>
          <p className="mt-2 text-sm text-[#17251B]/70">{error || t.common.loadErrorSubtitle}</p>
        </div>
      </div>
    );
  }

  const verifiedSocials = [
    { label: 'LinkedIn', href: content.socialLinks.linkedin },
    { label: 'Instagram', href: content.socialLinks.instagram },
    { label: 'Facebook', href: content.socialLinks.facebook },
    { label: 'X', href: content.socialLinks.x },
  ].filter((item) => item.href && item.href.trim().length > 0);

  return (
    <div className="min-h-screen bg-white text-[#17251B] flex flex-col">
      {/* Persistent Header — Existing Nav Links -> Language Toggle -> Start Project CTA */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#17251B]/10">
        <div className="max-w-[1200px] mx-auto px-6 h-20 flex items-center justify-between gap-8">
          <a
            href={homeHref}
            onClick={(e) => handleNavClick(e, homeHref, 'home')}
            aria-label={`DIGITIVA ${t.navigation.home}`}
            className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#26733F] rounded"
          >
            <DigitivaLogo logoUrl={data?.settings.logoUrl} />
          </a>

          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-8 text-[15px] font-medium text-[#17251B]/80">
            <a
              href={homeHref}
              onClick={(e) => handleNavClick(e, homeHref, 'home')}
              className="hover:text-[#26733F] transition-colors whitespace-nowrap shrink-0 py-2"
            >
              {t.navigation.home}
            </a>
            <a
              href={servicesHref}
              onClick={(e) => handleNavClick(e, servicesHref, 'who-we-are')}
              className="hover:text-[#26733F] transition-colors whitespace-nowrap shrink-0 py-2"
            >
              {t.navigation.about}
            </a>
            <a
              href={projectsHref}
              onClick={(e) => handleNavClick(e, projectsHref, 'our-projects')}
              className="hover:text-[#26733F] transition-colors whitespace-nowrap shrink-0 py-2"
            >
              {t.navigation.projects}
            </a>
            <a
              href={contactHref}
              onClick={(e) => handleNavClick(e, contactHref, 'contact')}
              className="hover:text-[#26733F] transition-colors whitespace-nowrap shrink-0 py-2"
            >
              {t.navigation.contact}
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {/* Compact Language Toggle immediately beside Start Project button */}
            <a
              href={switchHref}
              onClick={handleLanguageLinkClick}
              aria-label={t.navigation.switchLanguageLabel}
              title={t.navigation.switchLanguageLabel}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg border border-[#17251B]/15 bg-white text-[#17251B] text-xs font-semibold tracking-wide hover:border-[#26733F] hover:text-[#26733F] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#26733F]"
            >
              <Globe className="w-4 h-4 text-[#26733F]" aria-hidden="true" />
              <span>{t.navigation.targetCode}</span>
            </a>

            <a
              href={contactHref}
              onClick={(e) => handleNavClick(e, contactHref, 'contact')}
              className="hidden sm:inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-lg bg-[#26733F] text-white text-sm font-medium hover:bg-[#1e5c32] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F9CF00]"
            >
              {content.heroPrimaryCta || t.navigation.startProject}
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? t.navigation.closeMenu : t.navigation.openMenu}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#17251B]/15 text-[#17251B] hover:bg-[#F3F7F1]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#17251B]/10 bg-white px-6 py-4 space-y-2">
            {[
              { label: t.navigation.home, href: homeHref, section: 'home' },
              { label: t.navigation.about, href: servicesHref, section: 'who-we-are' },
              { label: t.navigation.projects, href: projectsHref, section: 'our-projects' },
              { label: t.navigation.contact, href: contactHref, section: 'contact' },
            ].map((item) => (
              <a
                key={item.section}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.href, item.section)}
                className="flex items-center min-h-[44px] px-3 rounded-lg text-base font-medium text-[#17251B] hover:bg-[#F3F7F1]"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-2 flex items-center gap-3">
              <a
                href={switchHref}
                onClick={handleLanguageLinkClick}
                aria-label={t.navigation.switchLanguageLabel}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg border border-[#17251B]/20 text-sm font-semibold text-[#17251B] hover:bg-[#F3F7F1] shrink-0"
              >
                <Globe className="w-4 h-4 text-[#26733F]" aria-hidden="true" />
                <span>{t.navigation.targetCode}</span>
              </a>
              <a
                href={contactHref}
                onClick={(e) => handleNavClick(e, contactHref, 'contact')}
                className="flex-1 flex items-center justify-center min-h-[44px] px-4 rounded-lg bg-[#26733F] text-white text-sm font-medium"
              >
                {content.heroPrimaryCta || t.navigation.startProject}
              </a>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* SECTION 01: HOMEPAGE / HERO */}
        <section id="home" className="relative overflow-hidden bg-[#17251B] text-white">
          <div className="absolute inset-0">
            <img
              src={content.heroImageUrl}
              alt="DIGITIVA"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#17251B]/95 via-[#17251B]/80 to-[#17251B]/45" />
          </div>

          <div className="relative max-w-[1200px] mx-auto px-6 py-24 md:py-32 lg:py-36">
            <div className="max-w-3xl">
              <p className="text-sm font-medium tracking-[0.14em] text-[#F9CF00] mb-5">
                {content.heroEyebrow}
              </p>
              <h1
                className="font-bold tracking-tight text-white leading-[1.08] [text-wrap:balance]"
                style={{ fontSize: 'clamp(2.375rem, 4.5vw, 4rem)' }}
              >
                {content.heroHeadline}
              </h1>
              <p className="mt-6 text-base md:text-lg leading-[1.6] text-white/85 max-w-2xl">
                {content.heroSubheadline}
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-5">
                <a
                  href={contactHref}
                  onClick={(e) => handleNavClick(e, contactHref, 'contact')}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-7 py-3 rounded-lg bg-[#F9CF00] text-[#17251B] text-sm font-semibold hover:bg-[#e5be00] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {content.heroPrimaryCta}
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href={projectsHref}
                  onClick={(e) => handleNavClick(e, projectsHref, 'our-projects')}
                  className="inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-lg border border-white/35 text-white text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                >
                  {content.heroSecondaryCta}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 02: WHO WE ARE & CONFIRMED SERVICES */}
        <section id="who-we-are" className="bg-[#F3F7F1] py-16 md:py-24">
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
              <div className="lg:col-span-5 flex flex-col">
                <div className="relative rounded-xl overflow-hidden border border-[#17251B]/10 bg-white flex-1 min-h-[320px]">
                  <img
                    src={content.whoImageUrl}
                    alt={content.whoHeadline}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover lg:h-full"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-center">
                <p className="text-sm font-medium tracking-[0.12em] text-[#26733F]">
                  {content.whoEyebrow}
                </p>
                <h2
                  className="mt-3 font-bold tracking-tight text-[#17251B] leading-[1.2] [text-wrap:balance]"
                  style={{ fontSize: 'clamp(1.875rem, 3vw, 2.5rem)' }}
                >
                  {content.whoHeadline}
                </h2>
                <p className="mt-5 text-base md:text-lg leading-[1.65] text-[#17251B]/80 max-w-2xl">
                  {content.whoDescription}
                </p>

                <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-[#17251B]/12">
                  {content.whoHighlights.map((hl) => (
                    <div key={hl.title}>
                      <h3 className="text-lg font-bold text-[#17251B]">{hl.title}</h3>
                      <p className="mt-1.5 text-sm leading-[1.55] text-[#17251B]/75">{hl.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Six Confirmed Service Areas */}
            <div id="services" className="mt-16 pt-14 border-t border-[#17251B]/12">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-sm font-medium tracking-[0.12em] text-[#26733F]">{t.servicesSection.eyebrow}</p>
                  <h3 className="mt-2 text-2xl md:text-[28px] font-bold text-[#17251B]">
                    {t.servicesSection.heading}
                  </h3>
                </div>
                <p className="text-sm text-[#17251B]/70 max-w-md">{t.servicesSection.subtext}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {services.map((service, index) => (
                  <div
                    key={service.id}
                    className="bg-white border border-[#17251B]/10 rounded-xl p-6 flex flex-col justify-between hover:border-[#26733F]/40 transition-colors"
                  >
                    <div>
                      <div className="text-xs font-mono text-[#26733F] font-medium tabular-nums">
                        {String(index + 1).padStart(2, '0')}.
                      </div>
                      <h4 className="mt-2 text-xl font-bold text-[#17251B]">{service.name}</h4>
                      <p className="mt-2.5 text-sm leading-[1.6] text-[#17251B]/75">{service.description}</p>
                    </div>
                    {service.deliverables.length > 0 && (
                      <div className="mt-5 pt-4 border-t border-[#17251B]/8 text-xs text-[#17251B]/65">
                        {service.deliverables.join(' · ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 03: OUR PROJECTS */}
        <section id="our-projects" className="bg-white py-16 md:py-24">
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div className="max-w-2xl">
                <p className="text-sm font-medium tracking-[0.12em] text-[#26733F]">
                  {content.projectsEyebrow}
                </p>
                <h2
                  className="mt-3 font-bold tracking-tight text-[#17251B] leading-[1.2]"
                  style={{ fontSize: 'clamp(1.875rem, 3vw, 2.5rem)' }}
                >
                  {content.projectsHeadline}
                </h2>
                <p className="mt-3 text-base md:text-lg leading-[1.6] text-[#17251B]/75">
                  {content.projectsIntro}
                </p>
              </div>
            </div>

            {/* Interactive Category Filter Controls */}
            <div className="flex flex-wrap items-center gap-2 mb-10" role="tablist" aria-label={t.navigation.projects}>
              <button
                type="button"
                role="tab"
                aria-selected={selectedServiceFilter === 'all'}
                onClick={() => setSelectedServiceFilter('all')}
                className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedServiceFilter === 'all'
                    ? 'bg-[#26733F] text-white'
                    : 'bg-[#F3F7F1] text-[#17251B]/80 hover:bg-[#e5ede1]'
                }`}
              >
                {t.projectsSection.allWork}
              </button>
              {services.map((service) => (
                <button
                  key={service.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedServiceFilter === String(service.id)}
                  onClick={() => setSelectedServiceFilter(String(service.id))}
                  className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedServiceFilter === String(service.id)
                      ? 'bg-[#26733F] text-white'
                      : 'bg-[#F3F7F1] text-[#17251B]/80 hover:bg-[#e5ede1]'
                  }`}
                >
                  {service.name}
                </button>
              ))}
            </div>

            {filteredProjects.length === 0 ? (
              <div className="border border-[#17251B]/12 rounded-xl bg-[#F3F7F1] p-12 text-center">
                <p className="text-base font-medium text-[#17251B]">{t.projectsSection.emptyTitle}</p>
                <p className="mt-1 text-sm text-[#17251B]/65">{t.projectsSection.emptySubtitle}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredProjects.map((project) => (
                  <article
                    key={project.id}
                    className="group bg-white border border-[#17251B]/12 rounded-xl overflow-hidden flex flex-col hover:border-[#26733F]/50 transition-colors"
                  >
                    <div className="aspect-[4/3] bg-[#F3F7F1] overflow-hidden relative">
                      {project.imageUrl ? (
                        <img
                          src={project.imageUrl}
                          alt={project.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-sm text-[#17251B]/50">
                          {t.projectsSection.projectImagePlaceholder}
                        </div>
                      )}
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-xs text-[#26733F] font-medium flex items-center gap-2">
                          <span>{project.serviceName}</span>
                          {project.isPlaceholder && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#17251B]/55">{t.projectsSection.wireframePlaceholder}</span>
                            </>
                          )}
                          {!project.isPlaceholder && project.clientName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#17251B]/60">{project.clientName}</span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-2.5 text-xl font-bold text-[#17251B] leading-[1.3]">
                          {project.title}
                        </h3>
                        <p className="mt-2 text-sm leading-[1.6] text-[#17251B]/75">
                          {project.summary}
                        </p>
                      </div>
                      <div className="mt-6 pt-4 border-t border-[#17251B]/8">
                        <a
                          href={`${projectsHref}/${project.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onSelectProjectSlug(project.slug);
                          }}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#26733F] hover:text-[#17251B] transition-colors"
                        >
                          {t.projectsSection.viewProject}
                          <ArrowRight className="w-4 h-4" />
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* SECTION 04: CONTACT US */}
        <section id="contact" className="bg-[#F3F7F1] py-16 md:py-24 border-t border-[#17251B]/10">
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              {/* Column A — Contact Information */}
              <div className="lg:col-span-5 flex flex-col justify-between">
                <div>
                  <p className="text-sm font-medium tracking-[0.12em] text-[#26733F]">{t.contactSection.eyebrow}</p>
                  <h2
                    className="mt-3 font-bold tracking-tight text-[#17251B] leading-[1.2] [text-wrap:balance]"
                    style={{ fontSize: 'clamp(1.875rem, 3vw, 2.5rem)' }}
                  >
                    {content.contactHeadline}
                  </h2>
                  <p className="mt-4 text-base md:text-lg leading-[1.6] text-[#17251B]/75">
                    {content.contactIntro}
                  </p>

                  <dl className="mt-8 space-y-5 text-sm">
                    {(content.contactLocationConfirmed || data?.settings.showUnconfirmedContactPlaceholders) && (
                      <div className="flex items-start gap-3">
                        <MapPin className="w-5 h-5 text-[#26733F] shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <dt className="font-medium text-[#17251B]">{t.contactSection.locationLabel}</dt>
                          <dd className="text-[#17251B]/75 mt-0.5">
                            {content.contactLocationConfirmed
                              ? content.contactLocation
                              : `${content.contactLocation} ${t.contactSection.locationUnconfirmedSuffix}`}
                          </dd>
                        </div>
                      </div>
                    )}

                    {(content.contactEmailConfirmed || data?.settings.showUnconfirmedContactPlaceholders) && (
                      <div className="flex items-start gap-3">
                        <Mail className="w-5 h-5 text-[#26733F] shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <dt className="font-medium text-[#17251B]">{t.contactSection.emailLabel}</dt>
                          <dd className="text-[#17251B]/75 mt-0.5">
                            {content.contactEmailConfirmed ? (
                              <a href={`mailto:${content.contactEmail}`} className="hover:text-[#26733F] underline underline-offset-4">
                                {content.contactEmail}
                              </a>
                            ) : (
                              t.contactSection.emailUnconfirmed
                            )}
                          </dd>
                        </div>
                      </div>
                    )}

                    {(content.contactPhoneConfirmed || data?.settings.showUnconfirmedContactPlaceholders) && (
                      <div className="flex items-start gap-3">
                        <Phone className="w-5 h-5 text-[#26733F] shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <dt className="font-medium text-[#17251B]">{t.contactSection.phoneLabel}</dt>
                          <dd className="text-[#17251B]/75 mt-0.5 tabular-nums">
                            {content.contactPhoneConfirmed
                              ? content.contactPhone
                              : t.contactSection.phoneUnconfirmed}
                          </dd>
                        </div>
                      </div>
                    )}
                  </dl>
                </div>

                {verifiedSocials.length > 0 && (
                  <div className="mt-10 pt-6 border-t border-[#17251B]/12">
                    <p className="text-xs font-medium text-[#17251B]/65 mb-3">{t.contactSection.officialChannels}</p>
                    <div className="flex flex-wrap gap-4">
                      {verifiedSocials.map((soc) => (
                        <a
                          key={soc.label}
                          href={soc.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-[#26733F] hover:text-[#17251B] underline underline-offset-4"
                        >
                          {soc.label}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Column B — Contact Form */}
              <div className="lg:col-span-7">
                <form
                  onSubmit={handleContactSubmit}
                  noValidate
                  className="bg-white border border-[#17251B]/12 rounded-xl p-6 md:p-8 space-y-5"
                >
                  {submitSuccess && (
                    <div
                      role="status"
                      className="flex items-start gap-3 p-4 rounded-lg bg-[#F3F7F1] border border-[#26733F]/30 text-[#17251B] text-sm"
                    >
                      <CheckCircle2 className="w-5 h-5 text-[#26733F] shrink-0 mt-0.5" />
                      <span>{submitSuccess}</span>
                    </div>
                  )}

                  {submitError && (
                    <div
                      role="alert"
                      className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-900 text-sm"
                    >
                      {submitError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="contact-name" className="block text-sm font-medium text-[#17251B] mb-1.5">
                        {t.contactSection.fullNameLabel} <span className="text-[#26733F]">*</span>
                      </label>
                      <input
                        id="contact-name"
                        name="fullName"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={t.contactSection.fullNamePlaceholder}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[#17251B]/20 bg-white text-[#17251B] text-sm focus:outline-none focus:border-[#26733F] focus:ring-2 focus:ring-[#26733F]/20"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="block text-sm font-medium text-[#17251B] mb-1.5">
                        {t.contactSection.emailFieldLabel} <span className="text-[#26733F]">*</span>
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t.contactSection.emailFieldPlaceholder}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[#17251B]/20 bg-white text-[#17251B] text-sm focus:outline-none focus:border-[#26733F] focus:ring-2 focus:ring-[#26733F]/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="block text-sm font-medium text-[#17251B] mb-1.5">
                      {t.contactSection.subjectLabel} <span className="text-[#26733F]">*</span>
                    </label>
                    <input
                      id="contact-subject"
                      name="subject"
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder={t.contactSection.subjectPlaceholder}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[#17251B]/20 bg-white text-[#17251B] text-sm focus:outline-none focus:border-[#26733F] focus:ring-2 focus:ring-[#26733F]/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-sm font-medium text-[#17251B] mb-1.5">
                      {t.contactSection.messageLabel} <span className="text-[#26733F]">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={5}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t.contactSection.messagePlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#17251B]/20 bg-white text-[#17251B] text-sm focus:outline-none focus:border-[#26733F] focus:ring-2 focus:ring-[#26733F]/20"
                    />
                  </div>

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full sm:w-auto min-h-[46px] px-7 py-2.5 rounded-lg bg-[#26733F] text-white text-sm font-medium hover:bg-[#1e5c32] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {submitting ? t.contactSection.sendingButton : t.contactSection.sendButton}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-[#17251B] text-white border-t border-white/10">
        <div className="max-w-[1200px] mx-auto px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <DigitivaLogo variant="dark" showSignature logoUrl={data?.settings.logoUrl} />
            <p className="mt-4 text-sm text-white/65">
              © {content.footerCopyrightYear || new Date().getFullYear()} DIGITIVA. {t.common.allRightsReserved}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm">
            <a href={homeHref} onClick={(e) => handleNavClick(e, homeHref, 'home')} className="text-white/75 hover:text-[#F9CF00] transition-colors">
              {t.navigation.home}
            </a>
            <a href={servicesHref} onClick={(e) => handleNavClick(e, servicesHref, 'who-we-are')} className="text-white/75 hover:text-[#F9CF00] transition-colors">
              {t.navigation.about}
            </a>
            <a href={projectsHref} onClick={(e) => handleNavClick(e, projectsHref, 'our-projects')} className="text-white/75 hover:text-[#F9CF00] transition-colors">
              {t.navigation.projects}
            </a>
            <a href={contactHref} onClick={(e) => handleNavClick(e, contactHref, 'contact')} className="text-white/75 hover:text-[#F9CF00] transition-colors">
              {t.navigation.contact}
            </a>
            {verifiedSocials.map((soc) => (
              <a
                key={soc.label}
                href={soc.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/75 hover:text-[#F9CF00] transition-colors"
              >
                {soc.label}
              </a>
            ))}
            <button
              type="button"
              onClick={onOpenBackOffice}
              className="text-[#F9CF00] hover:text-white transition-colors font-medium cursor-pointer"
            >
              {t.navigation.backOffice}
            </button>
          </div>
        </div>
      </footer>

      {/* Project Detail Modal */}
      {activeProject && (
        <div
          className="fixed inset-0 z-50 bg-[#17251B]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={() => onSelectProjectSlug(null)}
        >
          <div
            className="bg-white border border-[#17251B]/15 rounded-xl max-w-2xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {activeProject.imageUrl && (
              <div className="aspect-[16/9] bg-[#F3F7F1] overflow-hidden">
                <img
                  src={activeProject.imageUrl}
                  alt={activeProject.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="p-6 md:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#26733F]">
                    {activeProject.serviceName}
                    {activeProject.isPlaceholder
                      ? ` · ${t.projectsSection.wireframePlaceholder}`
                      : activeProject.clientName
                        ? ` · ${activeProject.clientName}`
                        : ''}
                  </p>
                  <h3 id="project-modal-title" className="mt-2 text-2xl font-bold text-[#17251B]">
                    {activeProject.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectProjectSlug(null)}
                  aria-label={t.projectsSection.closeDetails}
                  className="w-10 h-10 rounded-lg border border-[#17251B]/15 flex items-center justify-center text-[#17251B] hover:bg-[#F3F7F1]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-4 text-sm md:text-base leading-[1.65] text-[#17251B]/80">
                {activeProject.summary}
              </p>
              <div className="mt-6 pt-5 border-t border-[#17251B]/10 flex items-center justify-between">
                <a
                  href={contactHref}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectProjectSlug(null);
                    onNavigatePath(contactHref, 'contact');
                  }}
                  className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-lg bg-[#26733F] text-white text-sm font-medium hover:bg-[#1e5c32]"
                >
                  {t.projectsSection.inquireSimilar}
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => onSelectProjectSlug(null)}
                  className="text-sm font-medium text-[#17251B]/70 hover:text-[#17251B]"
                >
                  {t.common.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
