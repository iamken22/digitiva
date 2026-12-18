import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  ALL_MODULES,
  computeTranslationStatus,
  db,
  initDatabase,
  logAudit,
  normalizeLocale,
} from './server/db.ts';
import {
  createSession,
  hashPassword,
  requireAuth,
  requirePermission,
  revokeSession,
  verifyPassword,
  type AuthedRequest,
} from './server/auth.ts';
import type {
  AgencySettings,
  BilingualSiteContent,
  Locale,
  ModuleId,
  PermissionAction,
  ProjectTranslationFields,
  RolePermissions,
  ServiceTranslationFields,
  SiteContent,
} from './src/types/digitiva.ts';

initDatabase();

const PORT = 3000;
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '1mb' }));

function timingSafeMatch(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

const authAttempts = new Map<string, { count: number; resetAt: number }>();
function checkAuthRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxAttempts = 25;
  const entry = authAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxAttempts) {
    return false;
  }
  entry.count += 1;
  return true;
}

function isValidEmail(value: unknown): value is string {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) && value.length <= 160;
}

function isSafeMediaUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `item-${Date.now()}`;
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function getSiteContentForLocale(locale: Locale): SiteContent {
  const key = locale === 'en' ? 'main_en' : 'main_fr';
  const row = db.prepare('SELECT value_json FROM site_content WHERE key = ?').get(key) as
    | { value_json: string }
    | undefined;
  if (row) return JSON.parse(row.value_json) as SiteContent;

  const fallback = db.prepare("SELECT value_json FROM site_content WHERE key = 'main_fr'").get() as
    | { value_json: string }
    | undefined;
  if (fallback) return JSON.parse(fallback.value_json) as SiteContent;

  const legacy = db.prepare("SELECT value_json FROM site_content WHERE key = 'main'").get() as { value_json: string };
  return JSON.parse(legacy.value_json) as SiteContent;
}

function getBilingualSiteContent(): BilingualSiteContent {
  return {
    fr: getSiteContentForLocale('fr'),
    en: getSiteContentForLocale('en'),
  };
}

function getAgencySettings(): AgencySettings {
  const row = db.prepare("SELECT value_json FROM settings WHERE key = 'agency'").get() as { value_json: string };
  return JSON.parse(row.value_json) as AgencySettings;
}

interface StoredBrandLogo {
  mimeType: string;
  dataBase64: string;
  fileName: string;
  updatedAt: string;
}

function sanitizeSvgMarkup(rawSvg: string): string | null {
  const trimmed = rawSvg.trim();
  if (!/<svg[\s>]/i.test(trimmed)) return null;
  const cleaned = trimmed
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<(iframe|object|embed)[\s\S]*?>[\s\S]*?<\/\1>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '');
  if (!/<svg[\s>]/i.test(cleaned)) return null;
  return cleaned;
}

function getActiveLogoRecord(): { mimeType: string; buffer: Buffer; updatedAt: string } | null {
  const diskCandidates = [
    path.resolve(process.cwd(), 'public', 'assets', 'digitiva-complet-bicolore.svg'),
    path.resolve(process.cwd(), 'public', 'assets', 'aistudio', 'digitiva-complet-bicolore.svg'),
    path.resolve(process.cwd(), 'src', 'assets', 'digitiva-complet-bicolore.svg'),
  ];
  for (const candidate of diskCandidates) {
    if (fs.existsSync(candidate)) {
      const stat = fs.statSync(candidate);
      return {
        mimeType: 'image/svg+xml',
        buffer: fs.readFileSync(candidate),
        updatedAt: String(Math.floor(stat.mtimeMs)),
      };
    }
  }

  const row = db.prepare("SELECT value_json, updated_at FROM settings WHERE key = 'brand_logo'").get() as
    | { value_json: string; updated_at: string }
    | undefined;
  if (!row) return null;
  try {
    const parsed = JSON.parse(row.value_json) as StoredBrandLogo;
    if (!parsed?.dataBase64 || !parsed?.mimeType) return null;
    return {
      mimeType: parsed.mimeType,
      buffer: Buffer.from(parsed.dataBase64, 'base64'),
      updatedAt: parsed.updatedAt || row.updated_at,
    };
  } catch {
    return null;
  }
}

function getPublicLogoUrl(): string | null {
  const logo = getActiveLogoRecord();
  if (!logo) return null;
  return `/api/public/logo?v=${encodeURIComponent(logo.updatedAt)}`;
}

function getServiceTranslationsMap(serviceId: number): Partial<Record<Locale, ServiceTranslationFields>> {
  const rows = db
    .prepare('SELECT * FROM service_translations WHERE service_id = ?')
    .all(serviceId) as Array<Record<string, unknown>>;

  const map: Partial<Record<Locale, ServiceTranslationFields>> = {};
  for (const r of rows) {
    const loc = normalizeLocale(r.locale);
    map[loc] = {
      locale: loc,
      name: String(r.name),
      slug: String(r.slug),
      description: String(r.description),
      deliverables: JSON.parse(String(r.deliverables_json || '[]')) as string[],
      metaTitle: String(r.meta_title || ''),
      metaDescription: String(r.meta_description || ''),
    };
  }
  return map;
}

function getProjectTranslationsMap(projectId: number): Partial<Record<Locale, ProjectTranslationFields>> {
  const rows = db
    .prepare('SELECT * FROM project_translations WHERE project_id = ?')
    .all(projectId) as Array<Record<string, unknown>>;

  const map: Partial<Record<Locale, ProjectTranslationFields>> = {};
  for (const r of rows) {
    const loc = normalizeLocale(r.locale);
    map[loc] = {
      locale: loc,
      title: String(r.title),
      slug: String(r.slug),
      summary: String(r.summary),
      metaTitle: String(r.meta_title || ''),
      metaDescription: String(r.meta_description || ''),
    };
  }
  return map;
}

// ============================================================================
// PUBLIC FRONT-OFFICE API (LOCALE-AWARE WITH FRENCH DEFAULT & FALLBACK)
// ============================================================================

app.get('/api/public/site', (req, res) => {
  const locale = normalizeLocale(req.query.locale);
  const fallbackLocale: Locale = 'fr';
  const content = getSiteContentForLocale(locale);
  const settings = getAgencySettings();

  const serviceRows = db
    .prepare(
      'SELECT id, slug, name, description, deliverables_json, sort_order, is_active, updated_at FROM services WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'
    )
    .all() as Array<{
    id: number;
    slug: string;
    name: string;
    description: string;
    deliverables_json: string;
    sort_order: number;
    is_active: number;
    updated_at: string;
  }>;

  const projectRows = db
    .prepare(
      `SELECT
        p.id, p.title, p.slug, p.service_id, s.name AS service_name,
        p.client_id, c.name AS client_name, p.summary, p.status,
        p.is_published, p.is_placeholder, p.image_url, p.budget,
        p.start_date, p.due_date, p.created_at, p.updated_at
      FROM projects p
      JOIN services s ON s.id = p.service_id
      LEFT JOIN clients c ON c.id = p.client_id
      WHERE p.is_published = 1
      ORDER BY p.is_placeholder ASC, p.updated_at DESC, p.id DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const localizedServices = serviceRows.map((s) => {
    const tMap = getServiceTranslationsMap(s.id);
    const activeT = tMap[locale] || tMap[fallbackLocale] || tMap.en;
    return {
      id: s.id,
      slug: activeT?.slug || s.slug,
      name: activeT?.name || s.name,
      description: activeT?.description || s.description,
      deliverables: activeT?.deliverables || (JSON.parse(s.deliverables_json) as string[]),
      metaTitle: activeT?.metaTitle || '',
      metaDescription: activeT?.metaDescription || '',
      sortOrder: s.sort_order,
      isActive: Boolean(s.is_active),
      updatedAt: s.updated_at,
    };
  });

  const serviceNameLookup = new Map(localizedServices.map((s) => [s.id, s.name]));

  const localizedProjects = projectRows.map((p) => {
    const projectId = Number(p.id);
    const tMap = getProjectTranslationsMap(projectId);
    const activeT = tMap[locale] || tMap[fallbackLocale] || tMap.en;
    return {
      id: projectId,
      title: activeT?.title || String(p.title),
      slug: activeT?.slug || String(p.slug),
      alternateSlugs: {
        ...(tMap.fr?.slug ? { fr: tMap.fr.slug } : {}),
        ...(tMap.en?.slug ? { en: tMap.en.slug } : {}),
      },
      serviceId: Number(p.service_id),
      serviceName: serviceNameLookup.get(Number(p.service_id)) || String(p.service_name),
      clientId: p.client_id ? Number(p.client_id) : null,
      clientName: p.is_placeholder ? null : (p.client_name as string | null),
      summary: activeT?.summary || String(p.summary),
      metaTitle: activeT?.metaTitle || '',
      metaDescription: activeT?.metaDescription || '',
      status: p.status,
      isPublished: Boolean(p.is_published),
      isPlaceholder: Boolean(p.is_placeholder),
      imageUrl: String(p.image_url || ''),
      budget: 0,
      startDate: String(p.start_date || ''),
      dueDate: String(p.due_date || ''),
      createdAt: String(p.created_at),
      updatedAt: String(p.updated_at),
    };
  });

  res.json({
    locale,
    content,
    settings: {
      organizationName: settings.organizationName,
      officialSignature: settings.officialSignature,
      allowPublicContactForm: settings.allowPublicContactForm,
      showUnconfirmedContactPlaceholders: settings.showUnconfirmedContactPlaceholders,
      logoUrl: getPublicLogoUrl(),
    },
    services: localizedServices,
    projects: localizedProjects,
  });
});

app.get('/api/public/logo', (_req, res) => {
  const logo = getActiveLogoRecord();
  if (!logo) {
    res.status(404).end();
    return;
  }
  res.setHeader('Content-Type', logo.mimeType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
  res.setHeader('Cache-Control', 'public, max-age=60');
  res.send(logo.buffer);
});

app.post('/api/public/contact', (req, res) => {
  const settings = getAgencySettings();
  const locale = normalizeLocale(req.body?.locale);
  if (!settings.allowPublicContactForm) {
    res.status(503).json({
      error:
        locale === 'fr'
          ? 'Le formulaire de contact est temporairement suspendu.'
          : 'The contact form is temporarily paused.',
    });
    return;
  }

  const fullName = sanitizeText(req.body?.fullName, 120);
  const email = sanitizeText(req.body?.email, 160);
  const subject = sanitizeText(req.body?.subject, 180);
  const message = sanitizeText(req.body?.message, 4000);

  if (!fullName || fullName.length < 2) {
    res.status(400).json({
      error: locale === 'fr' ? 'Veuillez saisir votre nom complet.' : 'Please provide your full name.',
    });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({
      error: locale === 'fr' ? 'Veuillez saisir une adresse e-mail valide.' : 'Please enter a valid email address.',
    });
    return;
  }
  if (!subject || subject.length < 3) {
    res.status(400).json({
      error: locale === 'fr' ? 'Veuillez indiquer l’objet de votre demande.' : 'Please enter a subject for your inquiry.',
    });
    return;
  }
  if (!message || message.length < 10) {
    res.status(400).json({
      error:
        locale === 'fr'
          ? 'Veuillez rédiger un message d’au moins 10 caractères.'
          : 'Please provide at least 10 characters in your message.',
    });
    return;
  }

  const result = db
    .prepare(
      'INSERT INTO messages (full_name, email, subject, message, status) VALUES (?, ?, ?, ?, ?)'
    )
    .run(fullName, email.toLowerCase(), subject, message, 'new');

  logAudit(null, email.toLowerCase(), 'CONTACT_SUBMIT', 'messages', `Public inquiry (${locale}): "${subject}"`);

  res.status(201).json({
    id: Number(result.lastInsertRowid),
    message:
      locale === 'fr'
        ? 'Votre message a bien été transmis à l’équipe de coordination DIGITIVA.'
        : 'Your message has been received by the DIGITIVA coordination team.',
  });
});

// ============================================================================
// AUTHENTICATION ROUTES
// ============================================================================

app.get('/api/auth/status', (_req, res) => {
  const adminRow = db
    .prepare(
      `SELECT COUNT(*) AS c FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE r.slug = 'super_admin' AND u.status = 'active'`
    )
    .get() as { c: number };

  res.json({
    initialized: adminRow.c > 0,
    requiresSetupCode: Boolean(process.env.ADMIN_SETUP_CODE && process.env.ADMIN_SETUP_CODE.trim().length > 0),
    logoUrl: getPublicLogoUrl(),
  });
});

app.post('/api/auth/bootstrap', (req, res) => {
  if (!checkAuthRateLimit(req.ip || 'unknown')) {
    res.status(429).json({ error: 'Too many authentication attempts. Please wait a few minutes.' });
    return;
  }
  const existingAdmins = db
    .prepare(
      `SELECT COUNT(*) AS c FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE r.slug = 'super_admin' AND u.status = 'active'`
    )
    .get() as { c: number };

  if (existingAdmins.c > 0) {
    res.status(409).json({ error: 'Initial administrator has already been configured. Please sign in.' });
    return;
  }

  const expectedCode = process.env.ADMIN_SETUP_CODE?.trim();
  if (expectedCode) {
    const suppliedCode = sanitizeText(req.body?.setupCode, 128);
    if (!suppliedCode || !timingSafeMatch(suppliedCode, expectedCode)) {
      res.status(403).json({ error: 'Invalid setup code.' });
      return;
    }
  }

  const fullName = sanitizeText(req.body?.fullName, 120);
  const email = sanitizeText(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const preferredLocale = normalizeLocale(req.body?.preferredLocale);

  if (!fullName || fullName.length < 2) {
    res.status(400).json({ error: 'Full name is required.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'A valid email address is required.' });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    return;
  }

  const superAdminRole = db.prepare("SELECT id FROM roles WHERE slug = 'super_admin'").get() as
    | { id: number }
    | undefined;
  if (!superAdminRole) {
    res.status(500).json({ error: 'System roles not initialized.' });
    return;
  }

  const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existingEmail) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const passwordHash = hashPassword(password);
  const insert = db
    .prepare(
      `INSERT INTO users (full_name, email, password_hash, role_id, status, department, title, preferred_locale, last_login_at)
       VALUES (?, ?, ?, ?, 'active', 'Executive Board', 'Super Administrator', ?, datetime('now'))`
    )
    .run(fullName, email, passwordHash, superAdminRole.id, preferredLocale);

  const userId = Number(insert.lastInsertRowid);
  const token = createSession(userId);
  logAudit(userId, email, 'BOOTSTRAP_ADMIN', 'auth', `Claimed initial Super Admin account for ${email}`);

  const row = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.role_id, u.status, u.department, u.title, u.preferred_locale, u.created_at, u.last_login_at,
              r.name AS role_name, r.slug AS role_slug, r.permissions_json
       FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`
    )
    .get(userId) as Record<string, unknown>;

  res.status(201).json({
    token,
    user: {
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      roleId: row.role_id,
      roleName: row.role_name,
      roleSlug: row.role_slug,
      permissions: JSON.parse(String(row.permissions_json)),
      status: row.status,
      department: row.department,
      title: row.title,
      preferredLocale: normalizeLocale(row.preferred_locale),
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at,
    },
  });
});

app.post('/api/auth/login', (req, res) => {
  if (!checkAuthRateLimit(req.ip || 'unknown')) {
    res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes.' });
    return;
  }
  const email = sanitizeText(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password || password.length > 128) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const row = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.password_hash, u.role_id, u.status, u.department, u.title, u.preferred_locale,
              u.created_at, u.last_login_at, r.name AS role_name, r.slug AS role_slug, r.permissions_json
       FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = ?`
    )
    .get(email) as
    | {
        id: number;
        full_name: string;
        email: string;
        password_hash: string;
        role_id: number;
        status: 'active' | 'inactive';
        department: string;
        title: string;
        preferred_locale: string;
        created_at: string;
        last_login_at: string | null;
        role_name: string;
        role_slug: string;
        permissions_json: string;
      }
    | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (row.status !== 'active') {
    res.status(403).json({ error: 'This account is inactive. Contact an administrator.' });
    return;
  }

  db.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").run(row.id);
  const token = createSession(row.id);
  logAudit(row.id, row.email, 'LOGIN', 'auth', 'Signed into DIGITIVA Back Office');

  res.json({
    token,
    user: {
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      roleId: row.role_id,
      roleName: row.role_name,
      roleSlug: row.role_slug,
      permissions: JSON.parse(row.permissions_json) as RolePermissions,
      status: row.status,
      department: row.department,
      title: row.title,
      preferredLocale: normalizeLocale(row.preferred_locale),
      createdAt: row.created_at,
      lastLoginAt: new Date().toISOString(),
    },
  });
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  if (req.authToken) {
    revokeSession(req.authToken);
  }
  if (req.authUser) {
    logAudit(req.authUser.id, req.authUser.email, 'LOGOUT', 'auth', 'Signed out');
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: req.authUser });
});

app.put('/api/auth/locale', requireAuth, (req: AuthedRequest, res) => {
  const nextLocale = normalizeLocale(req.body?.locale);
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  db.prepare('UPDATE users SET preferred_locale = ? WHERE id = ?').run(nextLocale, req.authUser.id);
  res.json({ preferredLocale: nextLocale });
});

// ============================================================================
// BACK-OFFICE PROTECTED ROUTES (15 MODULES + BILINGUAL CMS + RBAC)
// ============================================================================

app.get('/api/admin/overview', requireAuth, requirePermission('overview', 'read'), (_req, res) => {
  const counts = {
    publishedProjects: (db.prepare('SELECT COUNT(*) AS c FROM projects WHERE is_published = 1').get() as { c: number }).c,
    totalProjects: (db.prepare('SELECT COUNT(*) AS c FROM projects').get() as { c: number }).c,
    activeServices: (db.prepare('SELECT COUNT(*) AS c FROM services WHERE is_active = 1').get() as { c: number }).c,
    activeClients: (db.prepare("SELECT COUNT(*) AS c FROM clients WHERE status = 'active'").get() as { c: number }).c,
    openTasks: (db.prepare("SELECT COUNT(*) AS c FROM tasks WHERE status != 'done'").get() as { c: number }).c,
    unreadMessages: (db.prepare("SELECT COUNT(*) AS c FROM messages WHERE status = 'new'").get() as { c: number }).c,
    teamMembers: (db.prepare('SELECT COUNT(*) AS c FROM team_members').get() as { c: number }).c,
    paidRevenue: (
      db.prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM financial_records WHERE record_type = 'invoice' AND status = 'paid'").get() as {
        total: number;
      }
    ).total,
    pendingRevenue: (
      db.prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM financial_records WHERE record_type = 'invoice' AND status IN ('pending','overdue')").get() as {
        total: number;
      }
    ).total,
  };

  const recentMessages = db
    .prepare('SELECT id, full_name, email, subject, status, created_at FROM messages ORDER BY id DESC LIMIT 5')
    .all() as Array<Record<string, unknown>>;

  const upcomingTasks = db
    .prepare(
      `SELECT t.id, t.title, t.priority, t.status, t.due_date, p.title AS project_title, tm.full_name AS assignee_name
       FROM tasks t
       LEFT JOIN projects p ON p.id = t.project_id
       LEFT JOIN team_members tm ON tm.id = t.assignee_id
       WHERE t.status != 'done'
       ORDER BY t.due_date ASC, t.id DESC LIMIT 6`
    )
    .all() as Array<Record<string, unknown>>;

  const recentActivity = db
    .prepare('SELECT id, user_email, action, module, summary, created_at FROM audit_logs ORDER BY id DESC LIMIT 8')
    .all() as Array<Record<string, unknown>>;

  res.json({
    counts,
    settings: getAgencySettings(),
    recentMessages: recentMessages.map((m) => ({
      id: m.id,
      fullName: m.full_name,
      email: m.email,
      subject: m.subject,
      status: m.status,
      createdAt: m.created_at,
    })),
    upcomingTasks: upcomingTasks.map((t) => ({
      id: t.id,
      title: t.title,
      priority: t.priority,
      status: t.status,
      dueDate: t.due_date,
      projectTitle: t.project_title,
      assigneeName: t.assignee_name,
    })),
    recentActivity: recentActivity.map((a) => ({
      id: a.id,
      userEmail: a.user_email,
      action: a.action,
      module: a.module,
      summary: a.summary,
      createdAt: a.created_at,
    })),
  });
});

app.get('/api/admin/analytics', requireAuth, requirePermission('analytics', 'read'), (_req, res) => {
  const projectsByService = db
    .prepare(
      `SELECT s.name AS label, COUNT(p.id) AS count, COALESCE(SUM(p.budget), 0) AS budget
       FROM services s
       LEFT JOIN projects p ON p.service_id = s.id
       GROUP BY s.id
       ORDER BY s.sort_order ASC`
    )
    .all() as Array<{ label: string; count: number; budget: number }>;

  const tasksByStatus = db
    .prepare('SELECT status, COUNT(*) AS count FROM tasks GROUP BY status')
    .all() as Array<{ status: string; count: number }>;

  const messagesByStatus = db
    .prepare('SELECT status, COUNT(*) AS count FROM messages GROUP BY status')
    .all() as Array<{ status: string; count: number }>;

  const financeSummary = db
    .prepare(
      `SELECT record_type AS recordType, status, COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count
       FROM financial_records
       GROUP BY record_type, status`
    )
    .all() as Array<{ recordType: string; status: string; total: number; count: number }>;

  const teamAllocation = db
    .prepare('SELECT full_name AS fullName, specialty, allocation_percent AS allocationPercent, availability FROM team_members ORDER BY allocation_percent DESC')
    .all() as Array<{ fullName: string; specialty: string; allocationPercent: number; availability: string }>;

  res.json({
    projectsByService,
    tasksByStatus,
    messagesByStatus,
    financeSummary,
    teamAllocation,
  });
});

app.get('/api/admin/reports', requireAuth, requirePermission('reports', 'read'), (_req, res) => {
  const auditLogs = db
    .prepare('SELECT id, user_id, user_email, action, module, summary, created_at FROM audit_logs ORDER BY id DESC LIMIT 100')
    .all() as Array<Record<string, unknown>>;

  res.json({
    auditLogs: auditLogs.map((l) => ({
      id: l.id,
      userId: l.user_id,
      userEmail: l.user_email,
      action: l.action,
      module: l.module,
      summary: l.summary,
      createdAt: l.created_at,
    })),
  });
});

// CONTENT MANAGEMENT (BILINGUAL FR + EN)
function sanitizeSiteContentInput(body: Partial<SiteContent>, current: SiteContent): SiteContent {
  return {
    heroEyebrow: sanitizeText(body.heroEyebrow ?? current.heroEyebrow, 80),
    heroHeadline: sanitizeText(body.heroHeadline ?? current.heroHeadline, 200),
    heroSubheadline: sanitizeText(body.heroSubheadline ?? current.heroSubheadline, 500),
    heroPrimaryCta: sanitizeText(body.heroPrimaryCta ?? current.heroPrimaryCta, 60),
    heroSecondaryCta: sanitizeText(body.heroSecondaryCta ?? current.heroSecondaryCta, 60),
    heroImageUrl: sanitizeText(body.heroImageUrl ?? current.heroImageUrl, 400) || current.heroImageUrl,
    whoEyebrow: sanitizeText(body.whoEyebrow ?? current.whoEyebrow, 80),
    whoHeadline: sanitizeText(body.whoHeadline ?? current.whoHeadline, 200),
    whoDescription: sanitizeText(body.whoDescription ?? current.whoDescription, 1500),
    whoHighlights: Array.isArray(body.whoHighlights)
      ? body.whoHighlights.slice(0, 3).map((h) => ({
          title: sanitizeText(h?.title, 80),
          description: sanitizeText(h?.description, 240),
        }))
      : current.whoHighlights,
    whoImageUrl: sanitizeText(body.whoImageUrl ?? current.whoImageUrl, 400) || current.whoImageUrl,
    projectsEyebrow: sanitizeText(body.projectsEyebrow ?? current.projectsEyebrow, 80),
    projectsHeadline: sanitizeText(body.projectsHeadline ?? current.projectsHeadline, 140),
    projectsIntro: sanitizeText(body.projectsIntro ?? current.projectsIntro, 400),
    contactHeadline: sanitizeText(body.contactHeadline ?? current.contactHeadline, 140),
    contactIntro: sanitizeText(body.contactIntro ?? current.contactIntro, 400),
    contactLocation: sanitizeText(body.contactLocation ?? current.contactLocation, 140),
    contactLocationConfirmed: Boolean(body.contactLocationConfirmed ?? current.contactLocationConfirmed),
    contactEmail: sanitizeText(body.contactEmail ?? current.contactEmail, 160),
    contactEmailConfirmed: Boolean(body.contactEmailConfirmed ?? current.contactEmailConfirmed),
    contactPhone: sanitizeText(body.contactPhone ?? current.contactPhone, 60),
    contactPhoneConfirmed: Boolean(body.contactPhoneConfirmed ?? current.contactPhoneConfirmed),
    socialLinks: {
      linkedin: isSafeMediaUrl(body.socialLinks?.linkedin)
        ? sanitizeText(body.socialLinks?.linkedin ?? current.socialLinks.linkedin, 300)
        : current.socialLinks.linkedin,
      instagram: isSafeMediaUrl(body.socialLinks?.instagram)
        ? sanitizeText(body.socialLinks?.instagram ?? current.socialLinks.instagram, 300)
        : current.socialLinks.instagram,
      facebook: isSafeMediaUrl(body.socialLinks?.facebook)
        ? sanitizeText(body.socialLinks?.facebook ?? current.socialLinks.facebook, 300)
        : current.socialLinks.facebook,
      x: isSafeMediaUrl(body.socialLinks?.x)
        ? sanitizeText(body.socialLinks?.x ?? current.socialLinks.x, 300)
        : current.socialLinks.x,
    },
    footerSignature: sanitizeText(body.footerSignature ?? current.footerSignature, 80) || 'BUILD YOUR FUTURE.',
    footerCopyrightYear: sanitizeText(body.footerCopyrightYear ?? current.footerCopyrightYear, 12) || '2026',
    seoTitle: sanitizeText(body.seoTitle ?? current.seoTitle ?? 'DIGITIVA — BUILD YOUR FUTURE.', 160),
    seoDescription: sanitizeText(body.seoDescription ?? current.seoDescription ?? '', 320),
  };
}

app.get('/api/admin/content', requireAuth, requirePermission('content', 'read'), (_req, res) => {
  res.json({ bilingual: getBilingualSiteContent() });
});

app.put('/api/admin/content', requireAuth, requirePermission('content', 'write'), (req: AuthedRequest, res) => {
  const payload = req.body as Partial<BilingualSiteContent>;
  if (!payload || typeof payload !== 'object' || !payload.fr || !payload.en) {
    res.status(400).json({ error: 'Both French (fr) and English (en) content payloads are required.' });
    return;
  }
  if (
    !isSafeMediaUrl(payload.fr.heroImageUrl) ||
    !isSafeMediaUrl(payload.fr.whoImageUrl) ||
    !isSafeMediaUrl(payload.en.heroImageUrl) ||
    !isSafeMediaUrl(payload.en.whoImageUrl)
  ) {
    res.status(400).json({ error: 'Invalid image URL protocol.' });
    return;
  }

  const current = getBilingualSiteContent();
  const updatedFr = sanitizeSiteContentInput(payload.fr, current.fr);
  const updatedEn = sanitizeSiteContentInput(payload.en, current.en);

  // Sync shared contact verification flags and social links across both locales
  const sharedContact = {
    contactLocation: updatedFr.contactLocation || updatedEn.contactLocation,
    contactLocationConfirmed: updatedFr.contactLocationConfirmed,
    contactEmail: updatedFr.contactEmail || updatedEn.contactEmail,
    contactEmailConfirmed: updatedFr.contactEmailConfirmed,
    contactPhone: updatedFr.contactPhone || updatedEn.contactPhone,
    contactPhoneConfirmed: updatedFr.contactPhoneConfirmed,
    socialLinks: updatedFr.socialLinks,
  };

  const finalFr: SiteContent = { ...updatedFr, ...sharedContact };
  const finalEn: SiteContent = { ...updatedEn, ...sharedContact };

  db.prepare(
    "INSERT INTO site_content (key, value_json, updated_at, updated_by) VALUES ('main_fr', ?, datetime('now'), ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at, updated_by = excluded.updated_by"
  ).run(JSON.stringify(finalFr), req.authUser?.id ?? null);

  db.prepare(
    "INSERT INTO site_content (key, value_json, updated_at, updated_by) VALUES ('main_en', ?, datetime('now'), ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at, updated_by = excluded.updated_by"
  ).run(JSON.stringify(finalEn), req.authUser?.id ?? null);

  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'UPDATE', 'content', 'Updated bilingual (FR/EN) website CMS content');
  res.json({ bilingual: { fr: finalFr, en: finalEn } });
});

// SERVICES MANAGEMENT (BILINGUAL FR + EN)
app.get('/api/admin/services', requireAuth, requirePermission('services', 'read'), (_req, res) => {
  const rows = db
    .prepare('SELECT id, slug, name, description, deliverables_json, sort_order, is_active, updated_at FROM services ORDER BY sort_order ASC, id ASC')
    .all() as Array<Record<string, unknown>>;

  res.json({
    services: rows.map((s) => {
      const id = Number(s.id);
      const tMap = getServiceTranslationsMap(id);
      const hasFr = Boolean(tMap.fr?.name?.trim());
      const hasEn = Boolean(tMap.en?.name?.trim());
      const primary = tMap.fr || tMap.en;

      return {
        id,
        slug: primary?.slug || String(s.slug),
        name: primary?.name || String(s.name),
        description: primary?.description || String(s.description),
        deliverables: primary?.deliverables || (JSON.parse(String(s.deliverables_json)) as string[]),
        sortOrder: Number(s.sort_order),
        isActive: Boolean(s.is_active),
        updatedAt: String(s.updated_at),
        translationStatus: computeTranslationStatus(hasFr, hasEn, Boolean(s.is_active)),
        translations: tMap,
      };
    }),
  });
});

function upsertServiceTranslation(
  serviceId: number,
  locale: Locale,
  data: Partial<ServiceTranslationFields> | undefined
): void {
  if (!data || !sanitizeText(data.name, 120)) return;
  const name = sanitizeText(data.name, 120);
  const slugBase = sanitizeText(data.slug, 140) || slugify(name);
  const slug = slugify(slugBase);
  const description = sanitizeText(data.description, 800);
  const deliverables = Array.isArray(data.deliverables)
    ? data.deliverables.map((d) => sanitizeText(d, 100)).filter(Boolean).slice(0, 8)
    : [];
  const metaTitle = sanitizeText(data.metaTitle, 160);
  const metaDescription = sanitizeText(data.metaDescription, 320);

  db.prepare(
    `INSERT INTO service_translations
      (service_id, locale, name, slug, description, deliverables_json, meta_title, meta_description, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(service_id, locale) DO UPDATE SET
      name = excluded.name,
      slug = excluded.slug,
      description = excluded.description,
      deliverables_json = excluded.deliverables_json,
      meta_title = excluded.meta_title,
      meta_description = excluded.meta_description,
      updated_at = excluded.updated_at`
  ).run(serviceId, locale, name, slug, description, JSON.stringify(deliverables), metaTitle, metaDescription);
}

app.post('/api/admin/services', requireAuth, requirePermission('services', 'write'), (req: AuthedRequest, res) => {
  const translations = (req.body?.translations || {}) as Partial<Record<Locale, ServiceTranslationFields>>;
  const frName = sanitizeText(translations.fr?.name, 120);
  const enName = sanitizeText(translations.en?.name, 120);

  const fallbackName = sanitizeText(req.body?.name, 120);
  const primaryName = frName || enName || fallbackName;
  if (!primaryName) {
    res.status(400).json({ error: 'At least a French or English service title is required.' });
    return;
  }

  const sortOrder = Number.isFinite(Number(req.body?.sortOrder)) ? Number(req.body.sortOrder) : 7;
  const isActive = req.body?.isActive === false ? 0 : 1;
  const baseSlug = `${slugify(primaryName)}-${Date.now().toString(36)}`;
  const primaryDesc = sanitizeText(translations.fr?.description || translations.en?.description || req.body?.description, 800);
  const primaryDeliv = translations.fr?.deliverables || translations.en?.deliverables || [];

  try {
    const result = db
      .prepare(
        'INSERT INTO services (slug, name, description, deliverables_json, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(baseSlug, primaryName, primaryDesc, JSON.stringify(primaryDeliv), sortOrder, isActive);

    const newId = Number(result.lastInsertRowid);
    if (frName) upsertServiceTranslation(newId, 'fr', translations.fr);
    if (enName) upsertServiceTranslation(newId, 'en', translations.en);

    logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'CREATE', 'services', `Created bilingual service "${primaryName}"`);
    res.status(201).json({ id: newId });
  } catch {
    res.status(409).json({ error: 'Duplicate service slug in the selected language.' });
  }
});

app.put('/api/admin/services/:id', requireAuth, requirePermission('services', 'write'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM services WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ error: 'Service not found.' });
    return;
  }

  const translations = (req.body?.translations || {}) as Partial<Record<Locale, ServiceTranslationFields>>;
  const frName = sanitizeText(translations.fr?.name, 120);
  const enName = sanitizeText(translations.en?.name, 120);
  const primaryName = frName || enName || sanitizeText(req.body?.name, 120);

  if (!primaryName) {
    res.status(400).json({ error: 'At least one language title is required.' });
    return;
  }

  const sortOrder = Number.isFinite(Number(req.body?.sortOrder)) ? Number(req.body.sortOrder) : 1;
  const isActive = req.body?.isActive === false ? 0 : 1;
  const primaryDesc = sanitizeText(translations.fr?.description || translations.en?.description || req.body?.description, 800);
  const primaryDeliv = translations.fr?.deliverables || translations.en?.deliverables || [];

  try {
    db.prepare(
      "UPDATE services SET name = ?, description = ?, deliverables_json = ?, sort_order = ?, is_active = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(primaryName, primaryDesc, JSON.stringify(primaryDeliv), sortOrder, isActive, id);

    if (frName) {
      upsertServiceTranslation(id, 'fr', translations.fr);
    } else if (translations.fr && !frName) {
      db.prepare("DELETE FROM service_translations WHERE service_id = ? AND locale = 'fr'").run(id);
    }

    if (enName) {
      upsertServiceTranslation(id, 'en', translations.en);
    } else if (translations.en && !enName) {
      db.prepare("DELETE FROM service_translations WHERE service_id = ? AND locale = 'en'").run(id);
    }

    logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'UPDATE', 'services', `Updated bilingual service "${primaryName}"`);
    res.json({ ok: true });
  } catch {
    res.status(409).json({ error: 'Slug already used by another service in that language.' });
  }
});

app.delete('/api/admin/services/:id', requireAuth, requirePermission('services', 'manage'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const inUse = db.prepare('SELECT COUNT(*) AS c FROM projects WHERE service_id = ?').get(id) as { c: number };
  if (inUse.c > 0) {
    res.status(409).json({ error: 'Cannot delete a service linked to existing projects. Deactivate it instead.' });
    return;
  }
  db.prepare('DELETE FROM services WHERE id = ?').run(id);
  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'DELETE', 'services', `Deleted service #${id}`);
  res.json({ ok: true });
});

// PROJECTS / PORTFOLIO MANAGEMENT (BILINGUAL FR + EN)
app.get('/api/admin/projects', requireAuth, requirePermission('projects', 'read'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT
        p.id, p.title, p.slug, p.service_id, s.name AS service_name,
        p.client_id, c.name AS client_name, p.summary, p.status,
        p.is_published, p.is_placeholder, p.image_url, p.budget,
        p.start_date, p.due_date, p.created_at, p.updated_at
      FROM projects p
      JOIN services s ON s.id = p.service_id
      LEFT JOIN clients c ON c.id = p.client_id
      ORDER BY p.updated_at DESC, p.id DESC`
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    projects: rows.map((p) => {
      const id = Number(p.id);
      const tMap = getProjectTranslationsMap(id);
      const hasFr = Boolean(tMap.fr?.title?.trim());
      const hasEn = Boolean(tMap.en?.title?.trim());
      const primary = tMap.fr || tMap.en;

      return {
        id,
        title: primary?.title || String(p.title),
        slug: primary?.slug || String(p.slug),
        serviceId: Number(p.service_id),
        serviceName: String(p.service_name),
        clientId: p.client_id ? Number(p.client_id) : null,
        clientName: p.client_name as string | null,
        summary: primary?.summary || String(p.summary),
        status: p.status,
        isPublished: Boolean(p.is_published),
        isPlaceholder: Boolean(p.is_placeholder),
        imageUrl: String(p.image_url || ''),
        budget: Number(p.budget || 0),
        startDate: String(p.start_date || ''),
        dueDate: String(p.due_date || ''),
        createdAt: String(p.created_at),
        updatedAt: String(p.updated_at),
        translationStatus: computeTranslationStatus(hasFr, hasEn, Boolean(p.is_published)),
        translations: tMap,
      };
    }),
  });
});

function upsertProjectTranslation(
  projectId: number,
  locale: Locale,
  data: Partial<ProjectTranslationFields> | undefined
): void {
  if (!data || !sanitizeText(data.title, 160)) return;
  const title = sanitizeText(data.title, 160);
  const slugBase = sanitizeText(data.slug, 160) || slugify(title);
  const slug = slugify(slugBase);
  const summary = sanitizeText(data.summary, 1200);
  const metaTitle = sanitizeText(data.metaTitle, 160);
  const metaDescription = sanitizeText(data.metaDescription, 320);

  db.prepare(
    `INSERT INTO project_translations
      (project_id, locale, title, slug, summary, meta_title, meta_description, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(project_id, locale) DO UPDATE SET
      title = excluded.title,
      slug = excluded.slug,
      summary = excluded.summary,
      meta_title = excluded.meta_title,
      meta_description = excluded.meta_description,
      updated_at = excluded.updated_at`
  ).run(projectId, locale, title, slug, summary, metaTitle, metaDescription);
}

app.post('/api/admin/projects', requireAuth, requirePermission('projects', 'write'), (req: AuthedRequest, res) => {
  const translations = (req.body?.translations || {}) as Partial<Record<Locale, ProjectTranslationFields>>;
  const frTitle = sanitizeText(translations.fr?.title, 160);
  const enTitle = sanitizeText(translations.en?.title, 160);
  const primaryTitle = frTitle || enTitle || sanitizeText(req.body?.title, 160);

  const serviceId = Number(req.body?.serviceId);
  const clientId = req.body?.clientId ? Number(req.body.clientId) : null;
  const summary = sanitizeText(translations.fr?.summary || translations.en?.summary || req.body?.summary, 1200);
  const status = ['planning', 'in_progress', 'review', 'completed'].includes(req.body?.status)
    ? req.body.status
    : 'planning';
  const isPublished = req.body?.isPublished ? 1 : 0;
  const isPlaceholder = req.body?.isPlaceholder ? 1 : 0;
  const imageUrl = sanitizeText(req.body?.imageUrl, 400);
  const budget = Number.isFinite(Number(req.body?.budget)) ? Math.max(0, Number(req.body.budget)) : 0;
  const startDate = sanitizeText(req.body?.startDate, 20);
  const dueDate = sanitizeText(req.body?.dueDate, 20);

  if (!primaryTitle || !Number.isInteger(serviceId)) {
    res.status(400).json({ error: 'Project title (FR or EN) and service category are required.' });
    return;
  }
  if (!isSafeMediaUrl(imageUrl)) {
    res.status(400).json({ error: 'Invalid project image URL.' });
    return;
  }

  const slug = `${slugify(primaryTitle)}-${Date.now().toString(36)}`;
  try {
    const result = db
      .prepare(
        `INSERT INTO projects (title, slug, service_id, client_id, summary, status, is_published, is_placeholder, image_url, budget, start_date, due_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(primaryTitle, slug, serviceId, clientId, summary, status, isPublished, isPlaceholder, imageUrl, budget, startDate, dueDate);

    const newId = Number(result.lastInsertRowid);
    if (frTitle) upsertProjectTranslation(newId, 'fr', translations.fr);
    if (enTitle) upsertProjectTranslation(newId, 'en', translations.en);

    logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'CREATE', 'projects', `Created bilingual project "${primaryTitle}"`);
    res.status(201).json({ id: newId });
  } catch {
    res.status(409).json({ error: 'Duplicate project slug in the selected language.' });
  }
});

app.put('/api/admin/projects/:id', requireAuth, requirePermission('projects', 'write'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM projects WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  const translations = (req.body?.translations || {}) as Partial<Record<Locale, ProjectTranslationFields>>;
  const frTitle = sanitizeText(translations.fr?.title, 160);
  const enTitle = sanitizeText(translations.en?.title, 160);
  const primaryTitle = frTitle || enTitle || sanitizeText(req.body?.title, 160);

  const serviceId = Number(req.body?.serviceId);
  const clientId = req.body?.clientId ? Number(req.body.clientId) : null;
  const summary = sanitizeText(translations.fr?.summary || translations.en?.summary || req.body?.summary, 1200);
  const status = ['planning', 'in_progress', 'review', 'completed'].includes(req.body?.status)
    ? req.body.status
    : 'planning';
  const isPublished = req.body?.isPublished ? 1 : 0;
  const isPlaceholder = req.body?.isPlaceholder ? 1 : 0;
  const imageUrl = sanitizeText(req.body?.imageUrl, 400);
  const budget = Number.isFinite(Number(req.body?.budget)) ? Math.max(0, Number(req.body.budget)) : 0;
  const startDate = sanitizeText(req.body?.startDate, 20);
  const dueDate = sanitizeText(req.body?.dueDate, 20);

  if (!primaryTitle || !Number.isInteger(serviceId)) {
    res.status(400).json({ error: 'Project title and service category are required.' });
    return;
  }
  if (!isSafeMediaUrl(imageUrl)) {
    res.status(400).json({ error: 'Invalid project image URL.' });
    return;
  }

  try {
    db.prepare(
      `UPDATE projects
       SET title = ?, service_id = ?, client_id = ?, summary = ?, status = ?,
           is_published = ?, is_placeholder = ?, image_url = ?, budget = ?,
           start_date = ?, due_date = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(primaryTitle, serviceId, clientId, summary, status, isPublished, isPlaceholder, imageUrl, budget, startDate, dueDate, id);

    if (req.body?.translations) {
      if (frTitle) {
        upsertProjectTranslation(id, 'fr', translations.fr);
      } else {
        db.prepare("DELETE FROM project_translations WHERE project_id = ? AND locale = 'fr'").run(id);
      }
      if (enTitle) {
        upsertProjectTranslation(id, 'en', translations.en);
      } else {
        db.prepare("DELETE FROM project_translations WHERE project_id = ? AND locale = 'en'").run(id);
      }
    }

    logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'UPDATE', 'projects', `Updated project "${primaryTitle}"`);
    res.json({ ok: true });
  } catch {
    res.status(409).json({ error: 'Slug already used by another project in that language.' });
  }
});

app.delete('/api/admin/projects/:id', requireAuth, requirePermission('projects', 'manage'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'DELETE', 'projects', `Deleted project #${id}`);
  res.json({ ok: true });
});

// CLIENT MANAGEMENT
app.get('/api/admin/clients', requireAuth, requirePermission('clients', 'read'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM projects p WHERE p.client_id = c.id) AS project_count
       FROM clients c ORDER BY c.id DESC`
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    clients: rows.map((c) => ({
      id: c.id,
      name: c.name,
      industry: c.industry,
      contactName: c.contact_name,
      contactEmail: c.contact_email,
      phone: c.phone,
      status: c.status,
      notes: c.notes,
      projectCount: c.project_count,
      createdAt: c.created_at,
    })),
  });
});

app.post('/api/admin/clients', requireAuth, requirePermission('clients', 'write'), (req: AuthedRequest, res) => {
  const name = sanitizeText(req.body?.name, 140);
  const industry = sanitizeText(req.body?.industry, 100);
  const contactName = sanitizeText(req.body?.contactName, 120);
  const contactEmail = sanitizeText(req.body?.contactEmail, 160);
  const phone = sanitizeText(req.body?.phone, 60);
  const status = ['active', 'prospect', 'archived'].includes(req.body?.status) ? req.body.status : 'active';
  const notes = sanitizeText(req.body?.notes, 1000);

  if (!name) {
    res.status(400).json({ error: 'Client organization name is required.' });
    return;
  }

  const result = db
    .prepare(
      'INSERT INTO clients (name, industry, contact_name, contact_email, phone, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(name, industry, contactName, contactEmail, phone, status, notes);

  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'CREATE', 'clients', `Added client "${name}"`);
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.put('/api/admin/clients/:id', requireAuth, requirePermission('clients', 'write'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const name = sanitizeText(req.body?.name, 140);
  if (!name) {
    res.status(400).json({ error: 'Client organization name is required.' });
    return;
  }
  const industry = sanitizeText(req.body?.industry, 100);
  const contactName = sanitizeText(req.body?.contactName, 120);
  const contactEmail = sanitizeText(req.body?.contactEmail, 160);
  const phone = sanitizeText(req.body?.phone, 60);
  const status = ['active', 'prospect', 'archived'].includes(req.body?.status) ? req.body.status : 'active';
  const notes = sanitizeText(req.body?.notes, 1000);

  db.prepare(
    'UPDATE clients SET name = ?, industry = ?, contact_name = ?, contact_email = ?, phone = ?, status = ?, notes = ? WHERE id = ?'
  ).run(name, industry, contactName, contactEmail, phone, status, notes, id);

  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'UPDATE', 'clients', `Updated client "${name}"`);
  res.json({ ok: true });
});

app.delete('/api/admin/clients/:id', requireAuth, requirePermission('clients', 'manage'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM clients WHERE id = ?').run(id);
  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'DELETE', 'clients', `Removed client #${id}`);
  res.json({ ok: true });
});

// TEAM MANAGEMENT
app.get('/api/admin/team', requireAuth, requirePermission('team', 'read'), (_req, res) => {
  const rows = db.prepare('SELECT * FROM team_members ORDER BY id ASC').all() as Array<Record<string, unknown>>;
  res.json({
    team: rows.map((m) => ({
      id: m.id,
      fullName: m.full_name,
      roleTitle: m.role_title,
      specialty: m.specialty,
      email: m.email,
      availability: m.availability,
      allocationPercent: m.allocation_percent,
      createdAt: m.created_at,
    })),
  });
});

app.post('/api/admin/team', requireAuth, requirePermission('team', 'write'), (req: AuthedRequest, res) => {
  const fullName = sanitizeText(req.body?.fullName, 120);
  const roleTitle = sanitizeText(req.body?.roleTitle, 120);
  const specialty = sanitizeText(req.body?.specialty, 120);
  const email = sanitizeText(req.body?.email, 160).toLowerCase();
  const availability = ['available', 'busy', 'leave'].includes(req.body?.availability) ? req.body.availability : 'available';
  const allocationPercent = Math.min(100, Math.max(0, Number(req.body?.allocationPercent) || 50));

  if (!fullName || !roleTitle || !isValidEmail(email)) {
    res.status(400).json({ error: 'Name, role title, and valid email are required.' });
    return;
  }

  try {
    const result = db
      .prepare(
        'INSERT INTO team_members (full_name, role_title, specialty, email, availability, allocation_percent) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(fullName, roleTitle, specialty, email, availability, allocationPercent);
    logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'CREATE', 'team', `Added team member "${fullName}"`);
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  } catch {
    res.status(409).json({ error: 'A team member with this email already exists.' });
  }
});

app.put('/api/admin/team/:id', requireAuth, requirePermission('team', 'write'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const fullName = sanitizeText(req.body?.fullName, 120);
  const roleTitle = sanitizeText(req.body?.roleTitle, 120);
  const specialty = sanitizeText(req.body?.specialty, 120);
  const email = sanitizeText(req.body?.email, 160).toLowerCase();
  const availability = ['available', 'busy', 'leave'].includes(req.body?.availability) ? req.body.availability : 'available';
  const allocationPercent = Math.min(100, Math.max(0, Number(req.body?.allocationPercent) || 0));

  if (!fullName || !roleTitle || !isValidEmail(email)) {
    res.status(400).json({ error: 'Name, role title, and valid email are required.' });
    return;
  }

  db.prepare(
    'UPDATE team_members SET full_name = ?, role_title = ?, specialty = ?, email = ?, availability = ?, allocation_percent = ? WHERE id = ?'
  ).run(fullName, roleTitle, specialty, email, availability, allocationPercent, id);

  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'UPDATE', 'team', `Updated team member "${fullName}"`);
  res.json({ ok: true });
});

app.delete('/api/admin/team/:id', requireAuth, requirePermission('team', 'manage'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM team_members WHERE id = ?').run(id);
  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'DELETE', 'team', `Removed team member #${id}`);
  res.json({ ok: true });
});

// TASK MANAGEMENT
app.get('/api/admin/tasks', requireAuth, requirePermission('tasks', 'read'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT t.*, p.title AS project_title, tm.full_name AS assignee_name
       FROM tasks t
       LEFT JOIN projects p ON p.id = t.project_id
       LEFT JOIN team_members tm ON tm.id = t.assignee_id
       ORDER BY CASE t.status WHEN 'in_progress' THEN 1 WHEN 'todo' THEN 2 WHEN 'review' THEN 3 ELSE 4 END, t.due_date ASC, t.id DESC`
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    tasks: rows.map((t) => ({
      id: t.id,
      title: t.title,
      projectId: t.project_id,
      projectTitle: t.project_title,
      assigneeId: t.assignee_id,
      assigneeName: t.assignee_name,
      priority: t.priority,
      status: t.status,
      dueDate: t.due_date,
      description: t.description,
      createdAt: t.created_at,
      updatedAt: t.updated_at,
    })),
  });
});

app.post('/api/admin/tasks', requireAuth, requirePermission('tasks', 'write'), (req: AuthedRequest, res) => {
  const title = sanitizeText(req.body?.title, 180);
  if (!title) {
    res.status(400).json({ error: 'Task title is required.' });
    return;
  }
  const projectId = req.body?.projectId ? Number(req.body.projectId) : null;
  const assigneeId = req.body?.assigneeId ? Number(req.body.assigneeId) : null;
  const priority = ['low', 'medium', 'high'].includes(req.body?.priority) ? req.body.priority : 'medium';
  const status = ['todo', 'in_progress', 'review', 'done'].includes(req.body?.status) ? req.body.status : 'todo';
  const dueDate = sanitizeText(req.body?.dueDate, 20);
  const description = sanitizeText(req.body?.description, 1000);

  const result = db
    .prepare(
      'INSERT INTO tasks (title, project_id, assignee_id, priority, status, due_date, description) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(title, projectId, assigneeId, priority, status, dueDate, description);

  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'CREATE', 'tasks', `Created task "${title}"`);
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.put('/api/admin/tasks/:id', requireAuth, requirePermission('tasks', 'write'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const title = sanitizeText(req.body?.title, 180);
  if (!title) {
    res.status(400).json({ error: 'Task title is required.' });
    return;
  }
  const projectId = req.body?.projectId ? Number(req.body.projectId) : null;
  const assigneeId = req.body?.assigneeId ? Number(req.body.assigneeId) : null;
  const priority = ['low', 'medium', 'high'].includes(req.body?.priority) ? req.body.priority : 'medium';
  const status = ['todo', 'in_progress', 'review', 'done'].includes(req.body?.status) ? req.body.status : 'todo';
  const dueDate = sanitizeText(req.body?.dueDate, 20);
  const description = sanitizeText(req.body?.description, 1000);

  db.prepare(
    "UPDATE tasks SET title = ?, project_id = ?, assignee_id = ?, priority = ?, status = ?, due_date = ?, description = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(title, projectId, assigneeId, priority, status, dueDate, description, id);

  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'UPDATE', 'tasks', `Updated task "${title}" (${status})`);
  res.json({ ok: true });
});

app.delete('/api/admin/tasks/:id', requireAuth, requirePermission('tasks', 'manage'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'DELETE', 'tasks', `Deleted task #${id}`);
  res.json({ ok: true });
});

// MESSAGES / CONTACT REQUESTS
app.get('/api/admin/messages', requireAuth, requirePermission('messages', 'read'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT m.*, tm.full_name AS assigned_name
       FROM messages m
       LEFT JOIN team_members tm ON tm.id = m.assigned_to
       ORDER BY m.id DESC`
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    messages: rows.map((m) => ({
      id: m.id,
      fullName: m.full_name,
      email: m.email,
      subject: m.subject,
      message: m.message,
      status: m.status,
      assignedTo: m.assigned_to,
      assignedName: m.assigned_name,
      internalNotes: m.internal_notes,
      createdAt: m.created_at,
      updatedAt: m.updated_at,
    })),
  });
});

app.put('/api/admin/messages/:id', requireAuth, requirePermission('messages', 'write'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const status = ['new', 'in_review', 'responded', 'archived'].includes(req.body?.status) ? req.body.status : 'in_review';
  const assignedTo = req.body?.assignedTo ? Number(req.body.assignedTo) : null;
  const internalNotes = sanitizeText(req.body?.internalNotes, 2000);

  db.prepare(
    "UPDATE messages SET status = ?, assigned_to = ?, internal_notes = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(status, assignedTo, internalNotes, id);

  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'UPDATE', 'messages', `Updated inquiry #${id} status to ${status}`);
  res.json({ ok: true });
});

app.delete('/api/admin/messages/:id', requireAuth, requirePermission('messages', 'manage'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM messages WHERE id = ?').run(id);
  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'DELETE', 'messages', `Deleted message #${id}`);
  res.json({ ok: true });
});

// DOCUMENTS MANAGEMENT
app.get('/api/admin/documents', requireAuth, requirePermission('documents', 'read'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT d.*, p.title AS project_title
       FROM documents d
       LEFT JOIN projects p ON p.id = d.project_id
       ORDER BY d.id DESC`
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    documents: rows.map((d) => ({
      id: d.id,
      title: d.title,
      category: d.category,
      projectId: d.project_id,
      projectTitle: d.project_title,
      fileRef: d.file_ref,
      version: d.version,
      uploadedByName: d.uploaded_by_name,
      createdAt: d.created_at,
    })),
  });
});

app.post('/api/admin/documents', requireAuth, requirePermission('documents', 'write'), (req: AuthedRequest, res) => {
  const title = sanitizeText(req.body?.title, 160);
  if (!title) {
    res.status(400).json({ error: 'Document title is required.' });
    return;
  }
  const category = ['proposal', 'contract', 'brand_guide', 'technical_spec', 'report'].includes(req.body?.category)
    ? req.body.category
    : 'proposal';
  const projectId = req.body?.projectId ? Number(req.body.projectId) : null;
  const fileRef = sanitizeText(req.body?.fileRef, 240);
  const version = sanitizeText(req.body?.version, 24) || '1.0';
  const uploadedByName = req.authUser?.fullName || 'Administrator';

  const result = db
    .prepare(
      'INSERT INTO documents (title, category, project_id, file_ref, version, uploaded_by_name) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(title, category, projectId, fileRef, version, uploadedByName);

  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'CREATE', 'documents', `Registered document "${title}" v${version}`);
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.delete('/api/admin/documents/:id', requireAuth, requirePermission('documents', 'manage'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM documents WHERE id = ?').run(id);
  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'DELETE', 'documents', `Removed document #${id}`);
  res.json({ ok: true });
});

// FINANCIAL MANAGEMENT
app.get('/api/admin/finance', requireAuth, requirePermission('finance', 'read'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT f.*, c.name AS client_name, p.title AS project_title
       FROM financial_records f
       LEFT JOIN clients c ON c.id = f.client_id
       LEFT JOIN projects p ON p.id = f.project_id
       ORDER BY f.issued_date DESC, f.id DESC`
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    records: rows.map((f) => ({
      id: f.id,
      referenceNumber: f.reference_number,
      clientId: f.client_id,
      clientName: f.client_name,
      projectId: f.project_id,
      projectTitle: f.project_title,
      recordType: f.record_type,
      amount: f.amount,
      currency: f.currency,
      status: f.status,
      issuedDate: f.issued_date,
      dueDate: f.due_date,
      notes: f.notes,
      createdAt: f.created_at,
    })),
  });
});

app.post('/api/admin/finance', requireAuth, requirePermission('finance', 'write'), (req: AuthedRequest, res) => {
  const referenceNumber = sanitizeText(req.body?.referenceNumber, 60);
  const recordType = req.body?.recordType === 'expense' ? 'expense' : 'invoice';
  const amount = Math.max(0, Number(req.body?.amount) || 0);
  const currency = ['XOF', 'EUR', 'USD'].includes(req.body?.currency) ? req.body.currency : 'XOF';
  const status = ['paid', 'pending', 'overdue', 'draft'].includes(req.body?.status) ? req.body.status : 'pending';
  const clientId = req.body?.clientId ? Number(req.body.clientId) : null;
  const projectId = req.body?.projectId ? Number(req.body.projectId) : null;
  const issuedDate = sanitizeText(req.body?.issuedDate, 20);
  const dueDate = sanitizeText(req.body?.dueDate, 20);
  const notes = sanitizeText(req.body?.notes, 500);

  if (!referenceNumber) {
    res.status(400).json({ error: 'Reference number is required.' });
    return;
  }

  try {
    const result = db
      .prepare(
        `INSERT INTO financial_records (reference_number, client_id, project_id, record_type, amount, currency, status, issued_date, due_date, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(referenceNumber, clientId, projectId, recordType, amount, currency, status, issuedDate, dueDate, notes);
    logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'CREATE', 'finance', `Created ${recordType} ${referenceNumber}`);
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  } catch {
    res.status(409).json({ error: 'Reference number already exists.' });
  }
});

app.put('/api/admin/finance/:id', requireAuth, requirePermission('finance', 'write'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const status = ['paid', 'pending', 'overdue', 'draft'].includes(req.body?.status) ? req.body.status : 'pending';
  const amount = Math.max(0, Number(req.body?.amount) || 0);
  const notes = sanitizeText(req.body?.notes, 500);
  const dueDate = sanitizeText(req.body?.dueDate, 20);

  db.prepare('UPDATE financial_records SET status = ?, amount = ?, notes = ?, due_date = ? WHERE id = ?').run(
    status,
    amount,
    notes,
    dueDate,
    id
  );
  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'UPDATE', 'finance', `Updated financial record #${id} (${status})`);
  res.json({ ok: true });
});

app.delete('/api/admin/finance/:id', requireAuth, requirePermission('finance', 'manage'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM financial_records WHERE id = ?').run(id);
  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'DELETE', 'finance', `Deleted financial record #${id}`);
  res.json({ ok: true });
});

// USER MANAGEMENT
app.get('/api/admin/users', requireAuth, requirePermission('users', 'read'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.role_id, u.status, u.department, u.title, u.preferred_locale, u.created_at, u.last_login_at,
              r.name AS role_name, r.slug AS role_slug
       FROM users u JOIN roles r ON r.id = u.role_id
       ORDER BY u.id ASC`
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    users: rows.map((u) => ({
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      roleId: u.role_id,
      roleName: u.role_name,
      roleSlug: u.role_slug,
      status: u.status,
      department: u.department,
      title: u.title,
      preferredLocale: normalizeLocale(u.preferred_locale),
      createdAt: u.created_at,
      lastLoginAt: u.last_login_at,
    })),
  });
});

app.post('/api/admin/users', requireAuth, requirePermission('users', 'write'), (req: AuthedRequest, res) => {
  const fullName = sanitizeText(req.body?.fullName, 120);
  const email = sanitizeText(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const roleId = Number(req.body?.roleId);
  const department = sanitizeText(req.body?.department, 100) || 'Operations';
  const title = sanitizeText(req.body?.title, 100) || 'Team Member';
  const preferredLocale = normalizeLocale(req.body?.preferredLocale);

  if (!fullName || !isValidEmail(email) || password.length < 8 || password.length > 128 || !Number.isInteger(roleId)) {
    res.status(400).json({ error: 'Valid name, email, role, and password (8-128 chars) are required.' });
    return;
  }

  const role = db.prepare('SELECT id FROM roles WHERE id = ?').get(roleId);
  if (!role) {
    res.status(400).json({ error: 'Selected role does not exist.' });
    return;
  }

  try {
    const result = db
      .prepare(
        'INSERT INTO users (full_name, email, password_hash, role_id, status, department, title, preferred_locale) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(fullName, email, hashPassword(password), roleId, 'active', department, title, preferredLocale);

    logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'CREATE', 'users', `Created user "${email}"`);
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  } catch {
    res.status(409).json({ error: 'A user with this email already exists.' });
  }
});

app.put('/api/admin/users/:id', requireAuth, requirePermission('users', 'write'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const fullName = sanitizeText(req.body?.fullName, 120);
  const roleId = Number(req.body?.roleId);
  const status = req.body?.status === 'inactive' ? 'inactive' : 'active';
  const department = sanitizeText(req.body?.department, 100);
  const title = sanitizeText(req.body?.title, 100);
  const newPassword = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!Number.isInteger(id) || id <= 0 || !fullName || !Number.isInteger(roleId)) {
    res.status(400).json({ error: 'Full name and role are required.' });
    return;
  }

  if (req.authUser?.id === id && status === 'inactive') {
    res.status(400).json({ error: 'You cannot deactivate your own active session account.' });
    return;
  }

  if (newPassword) {
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'Replacement password must be between 8 and 128 characters.' });
      return;
    }
    db.prepare(
      'UPDATE users SET full_name = ?, role_id = ?, status = ?, department = ?, title = ?, password_hash = ? WHERE id = ?'
    ).run(fullName, roleId, status, department, title, hashPassword(newPassword), id);
  } else {
    db.prepare('UPDATE users SET full_name = ?, role_id = ?, status = ?, department = ?, title = ? WHERE id = ?').run(
      fullName,
      roleId,
      status,
      department,
      title,
      id
    );
  }

  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'UPDATE', 'users', `Updated user #${id} (${fullName})`);
  res.json({ ok: true });
});

// ROLES & PERMISSIONS
app.get('/api/admin/roles', requireAuth, requirePermission('roles', 'read'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT r.*, (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) AS user_count
       FROM roles r ORDER BY r.id ASC`
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    roles: rows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      description: r.description,
      permissions: JSON.parse(String(r.permissions_json)) as RolePermissions,
      isSystem: Boolean(r.is_system),
      userCount: r.user_count,
      createdAt: r.created_at,
    })),
  });
});

function sanitizePermissions(raw: unknown): RolePermissions {
  const validActions = new Set<PermissionAction>(['read', 'write', 'manage']);
  const out = {} as RolePermissions;
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  for (const mod of ALL_MODULES) {
    const arr = Array.isArray(input[mod]) ? input[mod] : [];
    out[mod] = arr.filter((a): a is PermissionAction => typeof a === 'string' && validActions.has(a as PermissionAction));
  }
  return out;
}

app.post('/api/admin/roles', requireAuth, requirePermission('roles', 'manage'), (req: AuthedRequest, res) => {
  const name = sanitizeText(req.body?.name, 80);
  const description = sanitizeText(req.body?.description, 300);
  if (!name) {
    res.status(400).json({ error: 'Role name is required.' });
    return;
  }
  const slug = slugify(name).replace(/-/g, '_');
  const permissions = sanitizePermissions(req.body?.permissions);

  try {
    const result = db
      .prepare('INSERT INTO roles (name, slug, description, permissions_json, is_system) VALUES (?, ?, ?, ?, 0)')
      .run(name, slug, description, JSON.stringify(permissions));
    logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'CREATE', 'roles', `Created role "${name}"`);
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  } catch {
    res.status(409).json({ error: 'A role with this name already exists.' });
  }
});

app.put('/api/admin/roles/:id', requireAuth, requirePermission('roles', 'manage'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const role = db.prepare('SELECT id, slug, name FROM roles WHERE id = ?').get(id) as
    | { id: number; slug: string; name: string }
    | undefined;
  if (!role) {
    res.status(404).json({ error: 'Role not found.' });
    return;
  }
  if (role.slug === 'super_admin') {
    res.status(400).json({ error: 'Super Admin retains full access and cannot be restricted.' });
    return;
  }

  const name = sanitizeText(req.body?.name, 80) || role.name;
  const description = sanitizeText(req.body?.description, 300);
  const permissions = sanitizePermissions(req.body?.permissions);

  db.prepare('UPDATE roles SET name = ?, description = ?, permissions_json = ? WHERE id = ?').run(
    name,
    description,
    JSON.stringify(permissions),
    id
  );
  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'UPDATE', 'roles', `Updated permissions for "${name}"`);
  res.json({ ok: true });
});

app.delete('/api/admin/roles/:id', requireAuth, requirePermission('roles', 'manage'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const role = db.prepare('SELECT id, is_system FROM roles WHERE id = ?').get(id) as
    | { id: number; is_system: number }
    | undefined;
  if (!role) {
    res.status(404).json({ error: 'Role not found.' });
    return;
  }
  if (role.is_system) {
    res.status(400).json({ error: 'System roles cannot be deleted.' });
    return;
  }
  const assigned = db.prepare('SELECT COUNT(*) AS c FROM users WHERE role_id = ?').get(id) as { c: number };
  if (assigned.c > 0) {
    res.status(409).json({ error: 'Reassign users before deleting this role.' });
    return;
  }
  db.prepare('DELETE FROM roles WHERE id = ?').run(id);
  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'DELETE', 'roles', `Deleted custom role #${id}`);
  res.json({ ok: true });
});

// SETTINGS
app.get('/api/admin/settings', requireAuth, requirePermission('settings', 'read'), (_req, res) => {
  res.json({ settings: { ...getAgencySettings(), logoUrl: getPublicLogoUrl() } });
});

app.put('/api/admin/settings', requireAuth, requirePermission('settings', 'write'), (req: AuthedRequest, res) => {
  const current = getAgencySettings();
  const updated: AgencySettings = {
    organizationName: sanitizeText(req.body?.organizationName ?? current.organizationName, 80) || 'DIGITIVA',
    officialSignature: sanitizeText(req.body?.officialSignature ?? current.officialSignature, 80) || 'BUILD YOUR FUTURE.',
    defaultCurrency: ['XOF', 'EUR', 'USD'].includes(req.body?.defaultCurrency)
      ? req.body.defaultCurrency
      : current.defaultCurrency,
    defaultTimezone: sanitizeText(req.body?.defaultTimezone ?? current.defaultTimezone, 60) || 'Africa/Lome',
    allowPublicContactForm:
      typeof req.body?.allowPublicContactForm === 'boolean'
        ? req.body.allowPublicContactForm
        : current.allowPublicContactForm,
    showUnconfirmedContactPlaceholders:
      typeof req.body?.showUnconfirmedContactPlaceholders === 'boolean'
        ? req.body.showUnconfirmedContactPlaceholders
        : current.showUnconfirmedContactPlaceholders,
  };

  db.prepare("UPDATE settings SET value_json = ?, updated_at = datetime('now') WHERE key = 'agency'").run(
    JSON.stringify(updated)
  );
  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'UPDATE', 'settings', 'Updated agency settings');
  res.json({ settings: { ...updated, logoUrl: getPublicLogoUrl() } });
});

app.post('/api/admin/logo', requireAuth, requirePermission('settings', 'write'), (req: AuthedRequest, res) => {
  const allowedMimes = new Set(['image/svg+xml', 'image/png', 'image/jpeg', 'image/webp']);
  const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : '';
  const fileName = sanitizeText(req.body?.fileName, 120) || 'digitiva-complet-bicolore.svg';
  const rawBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64.trim() : '';

  if (!allowedMimes.has(mimeType) || !rawBase64) {
    res.status(400).json({ error: 'Please upload a valid SVG, PNG, JPG, or WebP logo file.' });
    return;
  }

  let buffer = Buffer.from(rawBase64, 'base64');
  if (buffer.length === 0 || buffer.length > 512 * 1024) {
    res.status(400).json({ error: 'Logo file must be under 512 KB.' });
    return;
  }

  let finalBase64 = rawBase64;
  if (mimeType === 'image/svg+xml') {
    const sanitized = sanitizeSvgMarkup(buffer.toString('utf8'));
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid SVG file.' });
      return;
    }
    buffer = Buffer.from(sanitized, 'utf8');
    finalBase64 = buffer.toString('base64');
  }

  const payload: StoredBrandLogo = {
    mimeType,
    dataBase64: finalBase64,
    fileName,
    updatedAt: String(Date.now()),
  };

  db.prepare(
    "INSERT INTO settings (key, value_json, updated_at) VALUES ('brand_logo', ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at"
  ).run(JSON.stringify(payload));

  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'UPDATE', 'settings', `Uploaded official brand logo (${fileName})`);
  res.json({ logoUrl: getPublicLogoUrl() });
});

app.delete('/api/admin/logo', requireAuth, requirePermission('settings', 'write'), (req: AuthedRequest, res) => {
  db.prepare("DELETE FROM settings WHERE key = 'brand_logo'").run();
  logAudit(req.authUser?.id ?? null, req.authUser?.email ?? 'unknown', 'DELETE', 'settings', 'Reset brand logo to default');
  res.json({ logoUrl: getPublicLogoUrl() });
});

// ============================================================================
// VITE / STATIC SERVING
// ============================================================================

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DIGITIVA platform server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
