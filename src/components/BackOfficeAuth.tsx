import React, { useState } from 'react';
import { ArrowLeft, Globe, Lock, ShieldCheck } from 'lucide-react';
import { DigitivaLogo } from './DigitivaLogo';
import { apiRequest, setAuthToken } from '../lib/api';
import { getDict } from '../i18n/translations';
import type { AuthUser, Locale } from '../types/digitiva';

interface BackOfficeAuthProps {
  initialized: boolean;
  requiresSetupCode: boolean;
  logoUrl?: string | null;
  initialLocale?: Locale;
  onAuthenticated: (user: AuthUser) => void;
  onBackToSite: () => void;
}

export function BackOfficeAuth({
  initialized,
  requiresSetupCode,
  logoUrl = null,
  initialLocale = 'fr',
  onAuthenticated,
  onBackToSite,
}: BackOfficeAuthProps) {
  const [uiLocale, setUiLocale] = useState<Locale>(initialLocale);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [setupCode, setSetupCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const t = getDict(uiLocale);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (!initialized) {
        const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/bootstrap', {
          method: 'POST',
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: email.trim(),
            password,
            setupCode: setupCode.trim(),
            preferredLocale: uiLocale,
          }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
      } else {
        const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.authFailed);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F3F7F1] flex flex-col justify-between p-6">
      <div className="max-w-[1200px] w-full mx-auto flex items-center justify-between gap-4">
        <DigitivaLogo logoUrl={logoUrl} />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setUiLocale((l) => (l === 'fr' ? 'en' : 'fr'))}
            aria-label={t.navigation.switchLanguageLabel}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/15 bg-white text-xs font-semibold text-[#17251B] hover:border-[#26733F] cursor-pointer"
          >
            <Globe className="w-4 h-4 text-[#26733F]" />
            <span>{uiLocale === 'fr' ? 'EN' : 'FR'}</span>
          </button>
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg border border-[#17251B]/15 bg-white text-sm font-medium text-[#17251B] hover:bg-[#F3F7F1] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.auth.publicWebsite}
          </button>
        </div>
      </div>

      <div className="max-w-md w-full mx-auto my-12 bg-white border border-[#17251B]/12 rounded-xl p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-[#F3F7F1] border border-[#26733F]/20 flex items-center justify-center text-[#26733F]">
            {initialized ? <Lock className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#17251B]">
              {initialized ? t.auth.signInTitle : t.auth.setupTitle}
            </h1>
            <p className="text-xs text-[#17251B]/65">
              {initialized ? t.auth.signInSubtitle : t.auth.setupSubtitle}
            </p>
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-900 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!initialized && (
            <div>
              <label htmlFor="auth-fullname" className="block text-sm font-medium text-[#17251B] mb-1.5">
                {t.auth.fullName}
              </label>
              <input
                id="auth-fullname"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Direction DIGITIVA"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-[#17251B]/20 text-sm focus:outline-none focus:border-[#26733F] focus:ring-2 focus:ring-[#26733F]/20"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-[#17251B] mb-1.5">
              {t.auth.workEmail}
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@digitiva.org"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-[#17251B]/20 text-sm focus:outline-none focus:border-[#26733F] focus:ring-2 focus:ring-[#26733F]/20"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-sm font-medium text-[#17251B] mb-1.5">
              {t.auth.password}
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.auth.passwordPlaceholder}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-[#17251B]/20 text-sm focus:outline-none focus:border-[#26733F] focus:ring-2 focus:ring-[#26733F]/20"
            />
          </div>

          {!initialized && requiresSetupCode && (
            <div>
              <label htmlFor="auth-setup-code" className="block text-sm font-medium text-[#17251B] mb-1.5">
                {t.auth.setupCode}
              </label>
              <input
                id="auth-setup-code"
                type="password"
                required
                value={setupCode}
                onChange={(e) => setSetupCode(e.target.value)}
                placeholder="ADMIN_SETUP_CODE"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-[#17251B]/20 text-sm focus:outline-none focus:border-[#26733F] focus:ring-2 focus:ring-[#26733F]/20"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] px-5 py-2.5 rounded-lg bg-[#26733F] text-white text-sm font-medium hover:bg-[#1e5c32] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting
              ? t.auth.processing
              : initialized
                ? t.auth.signInButton
                : t.auth.createAdminButton}
          </button>
        </form>
      </div>

      <p className="text-center text-xs text-[#17251B]/60">
        DIGITIVA {t.common.backOfficeLabel} · BUILD YOUR FUTURE.
      </p>
    </div>
  );
}
