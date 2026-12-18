import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { getDict } from '../../i18n/translations';
import type {
  BilingualSiteContent,
  ClientItem,
  Locale,
  ProjectItem,
  ProjectTranslationFields,
  ServiceItem,
  ServiceTranslationFields,
  TranslationStatus,
} from '../../types/digitiva';

interface SyncProps {
  locale?: Locale;
  onPublicDataChanged: () => void;
  notify: (msg: string) => void;
  canWrite: boolean;
  canManage: boolean;
}

const STUDIO_IMAGES = [
  { label: 'Studio Collaborative Workspace', url: '/src/assets/images/hero_digitiva_studio_1797414271372.jpg' },
  { label: 'Multidisciplinary Team Discussion', url: '/src/assets/images/about_digitiva_team_1797414272227.jpg' },
  { label: 'Branding & Stationery Showcase', url: '/src/assets/images/project_branding_showcase_1797414273791.jpg' },
  { label: 'Enterprise Web Platform', url: '/src/assets/images/project_web_platform_1797414272589.jpg' },
  { label: 'Mobile Companion App', url: '/src/assets/images/project_mobile_app_1797414273017.jpg' },
];

function LanguageTabs({
  activeTab,
  onChange,
  frComplete,
  enComplete,
  uiLocale = 'fr',
}: {
  activeTab: Locale;
  onChange: (loc: Locale) => void;
  frComplete?: boolean;
  enComplete?: boolean;
  uiLocale?: Locale;
}) {
  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F3F7F1] border border-[#17251B]/12" role="tablist">
      {(['fr', 'en'] as Locale[]).map((loc) => {
        const active = activeTab === loc;
        const complete = loc === 'fr' ? frComplete : enComplete;
        return (
          <button
            key={loc}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(loc)}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
              active ? 'bg-[#26733F] text-white' : 'text-[#17251B]/75 hover:text-[#17251B]'
            }`}
          >
            {loc === 'fr' ? 'FRANÇAIS' : 'ENGLISH'}
            {complete === false ? (uiLocale === 'fr' ? ' · Incomplet' : ' · Incomplete') : ''}
          </button>
        );
      })}
    </div>
  );
}

function TranslationStatusText({ status, locale }: { status?: TranslationStatus; locale: Locale }) {
  const t = getDict(locale);
  const s = status || 'missing';
  const colorClass =
    s === 'complete'
      ? 'text-[#26733F]'
      : s === 'partial'
        ? 'text-amber-700'
        : s === 'draft'
          ? 'text-[#17251B]/65'
          : 'text-red-700';

  return <span className={`text-xs font-medium ${colorClass}`}>{t.admin.statuses[s]}</span>;
}

export function ContentManagementView({ locale = 'fr', onPublicDataChanged, notify, canWrite }: SyncProps) {
  const [bilingual, setBilingual] = useState<BilingualSiteContent | null>(null);
  const [editLocale, setEditLocale] = useState<Locale>('fr');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest<{ bilingual: BilingualSiteContent }>('/api/admin/content').then((res) => setBilingual(res.bilingual));
  }, []);

  if (!bilingual) {
    return <div className="h-64 bg-white border border-[#17251B]/10 rounded-xl animate-pulse" />;
  }

  const activeContent = bilingual[editLocale];

  function updateField<K extends keyof typeof activeContent>(key: K, value: (typeof activeContent)[K]) {
    setBilingual((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [editLocale]: {
          ...prev[editLocale],
          [key]: value,
        },
      };
    });
  }

  function updateSharedContact<K extends keyof typeof activeContent>(key: K, value: (typeof activeContent)[K]) {
    setBilingual((prev) => {
      if (!prev) return prev;
      return {
        fr: { ...prev.fr, [key]: value },
        en: { ...prev.en, [key]: value },
      };
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!bilingual) return;
    setSaving(true);
    try {
      await apiRequest('/api/admin/content', {
        method: 'PUT',
        body: JSON.stringify(bilingual),
      });
      onPublicDataChanged();
      notify(
        locale === 'fr'
          ? 'Contenus FR et EN enregistrés et synchronisés avec le site public.'
          : 'FR and EN website content saved and synced live.'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save content.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white border border-[#17251B]/12 rounded-xl p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <LanguageTabs activeTab={editLocale} onChange={setEditLocale} uiLocale={locale} />
          <p className="text-xs text-[#17251B]/65">
            {editLocale === 'fr'
              ? 'Édition de la version française (/fr) — vos modifications non enregistrées restent en mémoire lors du changement d’onglet.'
              : 'Editing English version (/en) — unsaved edits are preserved when switching language tabs.'}
          </p>
        </div>
        {canWrite && (
          <button
            type="submit"
            disabled={saving}
            className="min-h-[40px] px-5 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium hover:bg-[#1e5c32] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save FR & EN Content'}
          </button>
        )}
      </div>

      <div className="bg-white border border-[#17251B]/12 rounded-xl p-6 space-y-5">
        <div className="border-b border-[#17251B]/10 pb-4">
          <h2 className="text-base font-bold text-[#17251B]">
            Hero Section ({editLocale.toUpperCase()})
          </h2>
          <p className="text-xs text-[#17251B]/65">Controls Section 01 on /{editLocale}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#17251B] mb-1.5">Eyebrow Signature</label>
            <input
              type="text"
              disabled={!canWrite}
              value={activeContent.heroEyebrow}
              onChange={(e) => updateField('heroEyebrow', e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#17251B] mb-1.5">Primary CTA Label</label>
            <input
              type="text"
              disabled={!canWrite}
              value={activeContent.heroPrimaryCta}
              onChange={(e) => updateField('heroPrimaryCta', e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#17251B] mb-1.5">Hero Headline (H1)</label>
          <input
            type="text"
            disabled={!canWrite}
            value={activeContent.heroHeadline}
            onChange={(e) => updateField('heroHeadline', e.target.value)}
            className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#17251B] mb-1.5">Supporting Subheadline</label>
          <textarea
            rows={2}
            disabled={!canWrite}
            value={activeContent.heroSubheadline}
            onChange={(e) => updateField('heroSubheadline', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
          />
        </div>
      </div>

      <div className="bg-white border border-[#17251B]/12 rounded-xl p-6 space-y-5">
        <div className="border-b border-[#17251B]/10 pb-4">
          <h2 className="text-base font-bold text-[#17251B]">
            Who We Are & SEO Metadata ({editLocale.toUpperCase()})
          </h2>
          <p className="text-xs text-[#17251B]/65">Localized institutional copy, section headings, and page SEO tags</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#17251B] mb-1.5">Who We Are Headline</label>
            <input
              type="text"
              disabled={!canWrite}
              value={activeContent.whoHeadline}
              onChange={(e) => updateField('whoHeadline', e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#17251B] mb-1.5">Projects Section Headline</label>
            <input
              type="text"
              disabled={!canWrite}
              value={activeContent.projectsHeadline}
              onChange={(e) => updateField('projectsHeadline', e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#17251B] mb-1.5">Institutional Description</label>
          <textarea
            rows={4}
            disabled={!canWrite}
            value={activeContent.whoDescription}
            onChange={(e) => updateField('whoDescription', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#17251B]/10">
          <div>
            <label className="block text-xs font-medium text-[#17251B] mb-1.5">SEO Meta Title ({editLocale.toUpperCase()})</label>
            <input
              type="text"
              disabled={!canWrite}
              value={activeContent.seoTitle || ''}
              onChange={(e) => updateField('seoTitle', e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#17251B] mb-1.5">SEO Meta Description ({editLocale.toUpperCase()})</label>
            <input
              type="text"
              disabled={!canWrite}
              value={activeContent.seoDescription || ''}
              onChange={(e) => updateField('seoDescription', e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#17251B]/12 rounded-xl p-6 space-y-5">
        <div className="border-b border-[#17251B]/10 pb-4">
          <h2 className="text-base font-bold text-[#17251B]">Public Contact Channels & Social URLs (Shared)</h2>
          <p className="text-xs text-[#17251B]/65">
            Mark channels as confirmed once verified so they display publicly across both languages
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#17251B]">Location</label>
            <input
              type="text"
              disabled={!canWrite}
              value={activeContent.contactLocation}
              onChange={(e) => updateSharedContact('contactLocation', e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
            />
            <label className="inline-flex items-center gap-2 text-xs text-[#17251B]/75">
              <input
                type="checkbox"
                disabled={!canWrite}
                checked={activeContent.contactLocationConfirmed}
                onChange={(e) => updateSharedContact('contactLocationConfirmed', e.target.checked)}
              />
              Confirmed for public display
            </label>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#17251B]">Official Email</label>
            <input
              type="email"
              disabled={!canWrite}
              value={activeContent.contactEmail}
              onChange={(e) => updateSharedContact('contactEmail', e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
            />
            <label className="inline-flex items-center gap-2 text-xs text-[#17251B]/75">
              <input
                type="checkbox"
                disabled={!canWrite}
                checked={activeContent.contactEmailConfirmed}
                onChange={(e) => updateSharedContact('contactEmailConfirmed', e.target.checked)}
              />
              Confirmed for public display
            </label>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#17251B]">Official Phone</label>
            <input
              type="text"
              disabled={!canWrite}
              value={activeContent.contactPhone}
              onChange={(e) => updateSharedContact('contactPhone', e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
            />
            <label className="inline-flex items-center gap-2 text-xs text-[#17251B]/75">
              <input
                type="checkbox"
                disabled={!canWrite}
                checked={activeContent.contactPhoneConfirmed}
                onChange={(e) => updateSharedContact('contactPhoneConfirmed', e.target.checked)}
              />
              Confirmed for public display
            </label>
          </div>
        </div>
      </div>
    </form>
  );
}

function emptyServiceTranslation(locale: Locale): ServiceTranslationFields {
  return {
    locale,
    name: '',
    slug: '',
    description: '',
    deliverables: [],
    metaTitle: '',
    metaDescription: '',
  };
}

export function ServicesManagementView({ locale = 'fr', onPublicDataChanged, notify, canWrite, canManage }: SyncProps) {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [creating, setCreating] = useState(false);

  const [editLocale, setEditLocale] = useState<Locale>('fr');
  const [translations, setTranslations] = useState<Record<Locale, ServiceTranslationFields>>({
    fr: emptyServiceTranslation('fr'),
    en: emptyServiceTranslation('en'),
  });
  const [deliverablesInputs, setDeliverablesInputs] = useState<Record<Locale, string>>({ fr: '', en: '' });
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);

  async function load() {
    const res = await apiRequest<{ services: ServiceItem[] }>('/api/admin/services');
    setServices(res.services);
  }

  useEffect(() => {
    load();
  }, []);

  function startEdit(s: ServiceItem) {
    setCreating(false);
    setEditing(s);
    const fr = s.translations?.fr || emptyServiceTranslation('fr');
    const en = s.translations?.en || emptyServiceTranslation('en');
    setTranslations({ fr, en });
    setDeliverablesInputs({
      fr: fr.deliverables.join(', '),
      en: en.deliverables.join(', '),
    });
    setSortOrder(s.sortOrder);
    setIsActive(s.isActive);
    setEditLocale('fr');
  }

  function startCreate() {
    setEditing(null);
    setCreating(true);
    setTranslations({
      fr: emptyServiceTranslation('fr'),
      en: emptyServiceTranslation('en'),
    });
    setDeliverablesInputs({ fr: '', en: '' });
    setSortOrder(services.length + 1);
    setIsActive(true);
    setEditLocale('fr');
  }

  function updateTrans(field: keyof ServiceTranslationFields, value: string) {
    setTranslations((prev) => ({
      ...prev,
      [editLocale]: {
        ...prev[editLocale],
        [field]: value,
      },
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      sortOrder,
      isActive,
      translations: {
        fr: {
          ...translations.fr,
          deliverables: deliverablesInputs.fr.split(',').map((d) => d.trim()).filter(Boolean),
        },
        en: {
          ...translations.en,
          deliverables: deliverablesInputs.en.split(',').map((d) => d.trim()).filter(Boolean),
        },
      },
    };

    try {
      if (editing) {
        await apiRequest(`/api/admin/services/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        notify('Service translations saved and synced.');
      } else {
        await apiRequest('/api/admin/services', { method: 'POST', body: JSON.stringify(payload) });
        notify('Bilingual service created.');
      }
      setEditing(null);
      setCreating(false);
      await load();
      onPublicDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save service.');
    }
  }

  async function handleDelete(id: number) {
    try {
      await apiRequest(`/api/admin/services/${id}`, { method: 'DELETE' });
      notify('Service deleted.');
      await load();
      onPublicDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Cannot delete service.');
    }
  }

  const activeTrans = translations[editLocale];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-[#17251B]/70">
          Manage French & English titles, slugs, deliverables, and SEO metadata per service pole.
        </p>
        {canWrite && (
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium hover:bg-[#1e5c32] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Service
          </button>
        )}
      </div>

      {(creating || editing) && (
        <form onSubmit={handleSubmit} className="bg-white border border-[#26733F]/40 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#17251B]/10 pb-4">
            <h3 className="text-base font-bold text-[#17251B]">
              {editing ? `Edit Service: ${editing.name}` : 'New Bilingual Service Pole'}
            </h3>
            <LanguageTabs
              activeTab={editLocale}
              onChange={setEditLocale}
              frComplete={Boolean(translations.fr.name.trim())}
              enComplete={Boolean(translations.en.name.trim())}
              uiLocale={locale}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">
                Service Title ({editLocale.toUpperCase()})
              </label>
              <input
                type="text"
                value={activeTrans.name}
                onChange={(e) => updateTrans('name', e.target.value)}
                placeholder={editLocale === 'fr' ? 'Nom en français' : 'English title'}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">
                URL Slug ({editLocale.toUpperCase()})
              </label>
              <input
                type="text"
                value={activeTrans.slug}
                onChange={(e) => updateTrans('slug', e.target.value)}
                placeholder="auto-generated-from-title"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">Display Order</label>
              <input
                type="number"
                min={1}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#17251B] mb-1">
              Description ({editLocale.toUpperCase()})
            </label>
            <textarea
              rows={2}
              value={activeTrans.description}
              onChange={(e) => updateTrans('description', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#17251B] mb-1">
              Deliverables ({editLocale.toUpperCase()}, comma-separated)
            </label>
            <input
              type="text"
              value={deliverablesInputs[editLocale]}
              onChange={(e) => setDeliverablesInputs((prev) => ({ ...prev, [editLocale]: e.target.value }))}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">
                SEO Meta Title ({editLocale.toUpperCase()})
              </label>
              <input
                type="text"
                value={activeTrans.metaTitle}
                onChange={(e) => updateTrans('metaTitle', e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">
                SEO Meta Description ({editLocale.toUpperCase()})
              </label>
              <input
                type="text"
                value={activeTrans.metaDescription}
                onChange={(e) => updateTrans('metaDescription', e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#17251B]">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Visible on public website
          </label>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="min-h-[40px] px-5 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium hover:bg-[#1e5c32] cursor-pointer"
            >
              Save Service Translations
            </button>
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-[#17251B]/20 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#17251B]/12 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F3F7F1] text-xs text-[#17251B]/70">
              <tr>
                <th className="px-6 py-3 font-medium">Order</th>
                <th className="px-6 py-3 font-medium">FR / EN Titles</th>
                <th className="px-6 py-3 font-medium">Translations</th>
                <th className="px-6 py-3 font-medium">Visibility</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17251B]/8">
              {services.map((s) => (
                <tr key={s.id} className="hover:bg-[#F3F7F1]/40">
                  <td className="px-6 py-3.5 font-mono text-xs tabular-nums">{String(s.sortOrder).padStart(2, '0')}</td>
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-[#17251B]">{s.translations?.fr?.name || s.name}</p>
                    <p className="text-xs text-[#17251B]/60">
                      EN: {s.translations?.en?.name || '—'}
                    </p>
                  </td>
                  <td className="px-6 py-3.5">
                    <TranslationStatusText status={s.translationStatus} locale={locale} />
                  </td>
                  <td className="px-6 py-3.5 text-xs font-medium">
                    <span className={s.isActive ? 'text-[#26733F]' : 'text-[#17251B]/50'}>
                      {s.isActive ? 'Public' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right whitespace-nowrap space-x-3">
                    {canWrite && (
                      <button
                        type="button"
                        onClick={() => startEdit(s)}
                        className="text-xs font-medium text-[#26733F] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    )}
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => handleDelete(s.id)}
                        className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function emptyProjectTranslation(locale: Locale): ProjectTranslationFields {
  return {
    locale,
    title: '',
    slug: '',
    summary: '',
    metaTitle: '',
    metaDescription: '',
  };
}

export function ProjectsManagementView({ locale = 'fr', onPublicDataChanged, notify, canWrite, canManage }: SyncProps) {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [editing, setEditing] = useState<ProjectItem | null>(null);
  const [creating, setCreating] = useState(false);

  const [editLocale, setEditLocale] = useState<Locale>('fr');
  const [translations, setTranslations] = useState<Record<Locale, ProjectTranslationFields>>({
    fr: emptyProjectTranslation('fr'),
    en: emptyProjectTranslation('en'),
  });
  const [serviceId, setServiceId] = useState<number>(1);
  const [clientId, setClientId] = useState<string>('');
  const [status, setStatus] = useState<ProjectItem['status']>('planning');
  const [isPublished, setIsPublished] = useState(false);
  const [isPlaceholder, setIsPlaceholder] = useState(false);
  const [imageUrl, setImageUrl] = useState(STUDIO_IMAGES[2].url);
  const [budget, setBudget] = useState(0);
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');

  async function loadAll() {
    const [pRes, sRes] = await Promise.all([
      apiRequest<{ projects: ProjectItem[] }>('/api/admin/projects'),
      apiRequest<{ services: ServiceItem[] }>('/api/admin/services'),
    ]);
    setProjects(pRes.projects);
    setServices(sRes.services);
    try {
      const cRes = await apiRequest<{ clients: ClientItem[] }>('/api/admin/clients');
      setClients(cRes.clients);
    } catch {
      setClients([]);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setTranslations({
      fr: emptyProjectTranslation('fr'),
      en: emptyProjectTranslation('en'),
    });
    setServiceId(services[0]?.id || 1);
    setClientId('');
    setStatus('planning');
    setIsPublished(false);
    setIsPlaceholder(false);
    setImageUrl(STUDIO_IMAGES[2].url);
    setBudget(0);
    setStartDate(new Date().toISOString().slice(0, 10));
    setDueDate('');
    setEditLocale('fr');
  }

  function openEdit(p: ProjectItem) {
    setCreating(false);
    setEditing(p);
    setTranslations({
      fr: p.translations?.fr || emptyProjectTranslation('fr'),
      en: p.translations?.en || emptyProjectTranslation('en'),
    });
    setServiceId(p.serviceId);
    setClientId(p.clientId ? String(p.clientId) : '');
    setStatus(p.status);
    setIsPublished(p.isPublished);
    setIsPlaceholder(p.isPlaceholder);
    setImageUrl(p.imageUrl || STUDIO_IMAGES[2].url);
    setBudget(p.budget);
    setStartDate(p.startDate);
    setDueDate(p.dueDate);
    setEditLocale('fr');
  }

  function updateTrans(field: keyof ProjectTranslationFields, value: string) {
    setTranslations((prev) => ({
      ...prev,
      [editLocale]: {
        ...prev[editLocale],
        [field]: value,
      },
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const hasBothLanguages = Boolean(translations.fr.title.trim() && translations.en.title.trim());
    const payload = {
      serviceId,
      clientId: clientId ? Number(clientId) : null,
      status,
      isPublished,
      isPlaceholder,
      imageUrl: imageUrl.trim(),
      budget,
      startDate,
      dueDate,
      translations,
    };

    try {
      if (editing) {
        await apiRequest(`/api/admin/projects/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiRequest('/api/admin/projects', { method: 'POST', body: JSON.stringify(payload) });
      }
      notify(
        isPublished && !hasBothLanguages
          ? 'Saved. Note: one language translation is still incomplete.'
          : 'Bilingual project saved and synced.'
      );
      setCreating(false);
      setEditing(null);
      await loadAll();
      onPublicDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save project.');
    }
  }

  async function togglePublish(p: ProjectItem) {
    try {
      await apiRequest(`/api/admin/projects/${p.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: p.title,
          summary: p.summary,
          serviceId: p.serviceId,
          clientId: p.clientId,
          status: p.status,
          isPublished: !p.isPublished,
          isPlaceholder: p.isPlaceholder,
          imageUrl: p.imageUrl,
          budget: p.budget,
          startDate: p.startDate,
          dueDate: p.dueDate,
        }),
      });
      notify(p.isPublished ? `"${p.title}" unpublished from website.` : `"${p.title}" published to public website.`);
      await loadAll();
      onPublicDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update publish status.');
    }
  }

  async function handleDelete(id: number) {
    try {
      await apiRequest(`/api/admin/projects/${id}`, { method: 'DELETE' });
      notify('Project removed.');
      await loadAll();
      onPublicDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete project.');
    }
  }

  const filtered = projects.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      (p.translations?.en?.title || '').toLowerCase().includes(search.toLowerCase()) ||
      p.serviceName.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const activeTrans = translations[editLocale];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="min-h-[40px] w-64 px-3.5 py-2 rounded-lg border border-[#17251B]/20 bg-white text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 bg-white text-sm"
          >
            <option value="all">All statuses</option>
            <option value="planning">Planning</option>
            <option value="in_progress">In Progress</option>
            <option value="review">Review</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium hover:bg-[#1e5c32] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Project
          </button>
        )}
      </div>

      {(creating || editing) && (
        <form onSubmit={handleSave} className="bg-white border border-[#26733F]/40 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#17251B]/10 pb-4">
            <h3 className="text-base font-bold text-[#17251B]">
              {editing ? `Edit Project: ${editing.title}` : 'Create Bilingual Project'}
            </h3>
            <LanguageTabs
              activeTab={editLocale}
              onChange={setEditLocale}
              frComplete={Boolean(translations.fr.title.trim())}
              enComplete={Boolean(translations.en.title.trim())}
              uiLocale={locale}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">
                Project Title ({editLocale.toUpperCase()})
              </label>
              <input
                type="text"
                value={activeTrans.title}
                onChange={(e) => updateTrans('title', e.target.value)}
                placeholder={editLocale === 'fr' ? 'Titre en français' : 'English title'}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">
                URL Slug ({editLocale.toUpperCase()})
              </label>
              <input
                type="text"
                value={activeTrans.slug}
                onChange={(e) => updateTrans('slug', e.target.value)}
                placeholder="auto-generated-slug"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">Service Category</label>
              <select
                value={serviceId}
                onChange={(e) => setServiceId(Number(e.target.value))}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#17251B] mb-1">
              Project Summary ({editLocale.toUpperCase()})
            </label>
            <textarea
              rows={3}
              value={activeTrans.summary}
              onChange={(e) => updateTrans('summary', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">
                SEO Meta Title ({editLocale.toUpperCase()})
              </label>
              <input
                type="text"
                value={activeTrans.metaTitle}
                onChange={(e) => updateTrans('metaTitle', e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">
                SEO Meta Description ({editLocale.toUpperCase()})
              </label>
              <input
                type="text"
                value={activeTrans.metaDescription}
                onChange={(e) => updateTrans('metaDescription', e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2 border-t border-[#17251B]/10">
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">Client</label>
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white"
              >
                <option value="">Internal / Unassigned</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">Delivery Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectItem['status'])}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white"
              >
                <option value="planning">Planning</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">Budget (XOF)</label>
              <input
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#17251B] mb-1">Cover Image Asset</label>
              <select
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white"
              >
                {STUDIO_IMAGES.map((img) => (
                  <option key={img.url} value={img.url}>
                    {img.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-6 pb-2">
              <label className="inline-flex items-center gap-2 text-xs text-[#17251B]">
                <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
                Publish on public website
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-[#17251B]">
                <input type="checkbox" checked={isPlaceholder} onChange={(e) => setIsPlaceholder(e.target.checked)} />
                Wireframe placeholder
              </label>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="min-h-[40px] px-5 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium hover:bg-[#1e5c32] cursor-pointer"
            >
              Save Project Translations
            </button>
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-[#17251B]/20 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#17251B]/12 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F3F7F1] text-xs text-[#17251B]/70">
              <tr>
                <th className="px-6 py-3 font-medium">Project (FR / EN)</th>
                <th className="px-6 py-3 font-medium">Service</th>
                <th className="px-6 py-3 font-medium">Translations</th>
                <th className="px-6 py-3 font-medium text-right">Budget</th>
                <th className="px-6 py-3 font-medium">Website Sync</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17251B]/8">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#F3F7F1]/40">
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-[#17251B]">{p.translations?.fr?.title || p.title}</p>
                    <p className="text-xs text-[#17251B]/60">
                      EN: {p.translations?.en?.title || '—'}
                    </p>
                  </td>
                  <td className="px-6 py-3.5 text-xs text-[#17251B]/80">{p.serviceName}</td>
                  <td className="px-6 py-3.5">
                    <TranslationStatusText status={p.translationStatus} locale={locale} />
                  </td>
                  <td className="px-6 py-3.5 text-xs font-mono text-right tabular-nums">
                    {new Intl.NumberFormat('en-US').format(p.budget)} XOF
                  </td>
                  <td className="px-6 py-3.5">
                    {canWrite ? (
                      <button
                        type="button"
                        onClick={() => togglePublish(p)}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                          p.isPublished ? 'text-[#26733F]' : 'text-[#17251B]/55 hover:text-[#17251B]'
                        }`}
                      >
                        {p.isPublished ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        {p.isPublished ? 'Published' : 'Draft'}
                      </button>
                    ) : (
                      <span className="text-xs">{p.isPublished ? 'Published' : 'Draft'}</span>
                    )}
                  </td>
                  <td className="px-6 py-3.5 text-right whitespace-nowrap space-x-3">
                    {canWrite && (
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="text-xs font-medium text-[#26733F] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    )}
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        aria-label={`Delete ${p.title}`}
                        className="text-xs font-medium text-red-700 hover:underline cursor-pointer inline-flex items-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
