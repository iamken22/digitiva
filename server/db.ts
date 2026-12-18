import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  AgencySettings,
  Locale,
  ModuleId,
  PermissionAction,
  RolePermissions,
  SiteContent,
  TranslationStatus,
} from '../src/types/digitiva.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'digitiva.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export const ALL_MODULES: ModuleId[] = [
  'overview',
  'analytics',
  'reports',
  'content',
  'services',
  'projects',
  'clients',
  'tasks',
  'team',
  'messages',
  'documents',
  'finance',
  'users',
  'roles',
  'settings',
];

function fullPermissions(): RolePermissions {
  const perms = {} as RolePermissions;
  for (const mod of ALL_MODULES) {
    perms[mod] = ['read', 'write', 'manage'];
  }
  return perms;
}

function buildPermissions(overrides: Partial<RolePermissions>): RolePermissions {
  const perms = {} as RolePermissions;
  for (const mod of ALL_MODULES) {
    perms[mod] = overrides[mod] ?? [];
  }
  return perms;
}

export function computeTranslationStatus(
  hasFr: boolean,
  hasEn: boolean,
  isPublished?: boolean
): TranslationStatus {
  if (!hasFr && !hasEn) return 'missing';
  if (hasFr && hasEn) {
    return isPublished === false ? 'draft' : 'complete';
  }
  return 'partial';
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      permissions_json TEXT NOT NULL,
      is_system INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role_id INTEGER NOT NULL REFERENCES roles(id),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
      department TEXT NOT NULL DEFAULT 'Management',
      title TEXT NOT NULL DEFAULT 'Administrator',
      preferred_locale TEXT NOT NULL DEFAULT 'fr' CHECK (preferred_locale IN ('fr', 'en')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_content (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_by INTEGER
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      deliverables_json TEXT NOT NULL DEFAULT '[]',
      sort_order INTEGER NOT NULL DEFAULT 1,
      is_active INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS service_translations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
      locale TEXT NOT NULL CHECK (locale IN ('fr', 'en')),
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      deliverables_json TEXT NOT NULL DEFAULT '[]',
      meta_title TEXT NOT NULL DEFAULT '',
      meta_description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (service_id, locale),
      UNIQUE (locale, slug)
    );

    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      industry TEXT NOT NULL DEFAULT '',
      contact_name TEXT NOT NULL DEFAULT '',
      contact_email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'prospect', 'archived')),
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      service_id INTEGER NOT NULL REFERENCES services(id),
      client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
      summary TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'planning' CHECK (status IN ('planning', 'in_progress', 'review', 'completed')),
      is_published INTEGER NOT NULL DEFAULT 0,
      is_placeholder INTEGER NOT NULL DEFAULT 0,
      image_url TEXT NOT NULL DEFAULT '',
      budget REAL NOT NULL DEFAULT 0,
      start_date TEXT NOT NULL DEFAULT '',
      due_date TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS project_translations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      locale TEXT NOT NULL CHECK (locale IN ('fr', 'en')),
      title TEXT NOT NULL,
      slug TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      meta_title TEXT NOT NULL DEFAULT '',
      meta_description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (project_id, locale),
      UNIQUE (locale, slug)
    );

    CREATE TABLE IF NOT EXISTS team_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      role_title TEXT NOT NULL,
      specialty TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available', 'busy', 'leave')),
      allocation_percent INTEGER NOT NULL DEFAULT 50,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      assignee_id INTEGER REFERENCES team_members(id) ON DELETE SET NULL,
      priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
      status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'review', 'done')),
      due_date TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_review', 'responded', 'archived')),
      assigned_to INTEGER REFERENCES team_members(id) ON DELETE SET NULL,
      internal_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'proposal' CHECK (category IN ('proposal', 'contract', 'brand_guide', 'technical_spec', 'report')),
      project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      file_ref TEXT NOT NULL DEFAULT '',
      version TEXT NOT NULL DEFAULT '1.0',
      uploaded_by_name TEXT NOT NULL DEFAULT 'System',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS financial_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_number TEXT NOT NULL UNIQUE,
      client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
      project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      record_type TEXT NOT NULL DEFAULT 'invoice' CHECK (record_type IN ('invoice', 'expense')),
      amount REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'XOF',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('paid', 'pending', 'overdue', 'draft')),
      issued_date TEXT NOT NULL DEFAULT '',
      due_date TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      user_email TEXT NOT NULL DEFAULT 'system',
      action TEXT NOT NULL,
      module TEXT NOT NULL,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Safe schema upgrade for existing databases created prior to bilingual support
  const userCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  if (!userCols.some((c) => c.name === 'preferred_locale')) {
    db.exec("ALTER TABLE users ADD COLUMN preferred_locale TEXT NOT NULL DEFAULT 'fr'");
  }

  seedInitialData();
  migrateBilingualContent();
}

function defaultEnglishSiteContent(): SiteContent {
  return {
    heroEyebrow: 'BUILD YOUR FUTURE.',
    heroHeadline: 'Transform ideas into solutions and ambitions into opportunities.',
    heroSubheadline:
      'DIGITIVA is a multidisciplinary Junior Enterprise uniting creativity, communication, and technology to help organisations solve real business challenges.',
    heroPrimaryCta: 'Start a Project',
    heroSecondaryCta: 'Explore Our Work',
    heroImageUrl: '/src/assets/images/hero_digitiva_studio_1797414271372.jpg',
    whoEyebrow: 'WHO WE ARE',
    whoHeadline: 'A multidisciplinary Junior Enterprise built for tangible impact.',
    whoDescription:
      'DIGITIVA is a multidisciplinary Junior Enterprise that brings together the talents, creativity and technological skills of young students to support organisations with communication, visibility, innovation and development challenges. Through a collaborative, solution-oriented approach, DIGITIVA transforms ideas into concrete outcomes and helps reveal the potential of brands and organisations.',
    whoHighlights: [
      {
        title: 'Creativity',
        description: 'Ideas developed into meaningful visual and strategic solutions.',
      },
      {
        title: 'Technology',
        description: 'Technological skills applied directly to practical business needs.',
      },
      {
        title: 'Collaboration',
        description: 'A collective, solution-oriented approach from discovery to delivery.',
      },
    ],
    whoImageUrl: '/src/assets/images/about_digitiva_team_1797414272227.jpg',
    projectsEyebrow: 'OUR PROJECTS',
    projectsHeadline: 'Selected Projects',
    projectsIntro:
      'Explore selected solutions across our six confirmed practice areas. Real client engagements published from our studio appear here.',
    contactHeadline: "Let's Build Something Together",
    contactIntro:
      'Have an initiative in mind or want to collaborate with our multidisciplinary teams? Send us a message and our coordination desk will follow up.',
    contactLocation: 'Lomé, Togo',
    contactLocationConfirmed: false,
    contactEmail: 'contact@digitiva.org',
    contactEmailConfirmed: false,
    contactPhone: '+228 00 00 00 00',
    contactPhoneConfirmed: false,
    socialLinks: {
      linkedin: '',
      instagram: '',
      facebook: '',
      x: '',
    },
    footerSignature: 'BUILD YOUR FUTURE.',
    footerCopyrightYear: '2026',
    seoTitle: 'DIGITIVA — BUILD YOUR FUTURE.',
    seoDescription:
      'DIGITIVA is a multidisciplinary Junior Enterprise transforming ideas into digital, creative, and business solutions.',
  };
}

function defaultFrenchSiteContent(base?: Partial<SiteContent>): SiteContent {
  return {
    heroEyebrow: 'BUILD YOUR FUTURE.',
    heroHeadline: 'Transformez vos idées en solutions et vos ambitions en opportunités.',
    heroSubheadline:
      'DIGITIVA est une Junior-Entreprise pluridisciplinaire réunissant créativité, communication et technologie pour accompagner les organisations dans leurs défis.',
    heroPrimaryCta: 'Démarrer un projet',
    heroSecondaryCta: 'Découvrir nos réalisations',
    heroImageUrl: base?.heroImageUrl || '/src/assets/images/hero_digitiva_studio_1797414271372.jpg',
    whoEyebrow: 'QUI SOMMES-NOUS',
    whoHeadline: 'Une Junior-Entreprise pluridisciplinaire tournée vers l’impact concret.',
    whoDescription:
      'DIGITIVA est une Junior-Entreprise pluridisciplinaire qui rassemble les talents, la créativité et les compétences technologiques de jeunes étudiants afin d’accompagner les organisations face à leurs enjeux de communication, de visibilité, d’innovation et de développement. Grâce à une approche collaborative et orientée solutions, DIGITIVA transforme les idées en réalisations concrètes et révèle le potentiel des marques et des organisations.',
    whoHighlights: [
      {
        title: 'Créativité',
        description: 'Des idées transformées en solutions visuelles et stratégiques pertinentes.',
      },
      {
        title: 'Technologie',
        description: 'Des compétences technologiques appliquées aux besoins concrets des organisations.',
      },
      {
        title: 'Collaboration',
        description: 'Une démarche collective orientée solutions, de l’écoute à la livraison.',
      },
    ],
    whoImageUrl: base?.whoImageUrl || '/src/assets/images/about_digitiva_team_1797414272227.jpg',
    projectsEyebrow: 'NOS RÉALISATIONS',
    projectsHeadline: 'Projets sélectionnés',
    projectsIntro:
      'Découvrez une sélection de réalisations issues de nos six pôles d’expertise confirmés. Les projets publiés depuis notre studio apparaissent ici.',
    contactHeadline: 'Construisons votre projet ensemble',
    contactIntro:
      'Vous avez une initiative en tête ou souhaitez collaborer avec nos équipes pluridisciplinaires ? Écrivez-nous et notre pôle coordination vous répondra rapidement.',
    contactLocation: base?.contactLocation || 'Lomé, Togo',
    contactLocationConfirmed: base?.contactLocationConfirmed ?? false,
    contactEmail: base?.contactEmail || 'contact@digitiva.org',
    contactEmailConfirmed: base?.contactEmailConfirmed ?? false,
    contactPhone: base?.contactPhone || '+228 00 00 00 00',
    contactPhoneConfirmed: base?.contactPhoneConfirmed ?? false,
    socialLinks: base?.socialLinks || {
      linkedin: '',
      instagram: '',
      facebook: '',
      x: '',
    },
    footerSignature: 'BUILD YOUR FUTURE.',
    footerCopyrightYear: base?.footerCopyrightYear || '2026',
    seoTitle: 'DIGITIVA — BUILD YOUR FUTURE.',
    seoDescription:
      'DIGITIVA est une Junior-Entreprise pluridisciplinaire qui transforme vos idées en solutions digitales, créatives et stratégiques.',
  };
}

function seedInitialData(): void {
  const roleCount = db.prepare('SELECT COUNT(*) as c FROM roles').get() as { c: number };
  if (roleCount.c === 0) {
    const insertRole = db.prepare(
      'INSERT INTO roles (name, slug, description, permissions_json, is_system) VALUES (?, ?, ?, ?, ?)'
    );

    insertRole.run(
      'Super Admin',
      'super_admin',
      'Full unrestricted access across all back-office modules, RBAC, and system settings.',
      JSON.stringify(fullPermissions()),
      1
    );

    insertRole.run(
      'Agency Manager',
      'agency_manager',
      'Manages operations, projects, clients, team members, services, and reports.',
      JSON.stringify(
        buildPermissions({
          overview: ['read'],
          analytics: ['read'],
          reports: ['read', 'write'],
          content: ['read', 'write'],
          services: ['read', 'write'],
          projects: ['read', 'write', 'manage'],
          clients: ['read', 'write', 'manage'],
          tasks: ['read', 'write', 'manage'],
          team: ['read', 'write', 'manage'],
          messages: ['read', 'write', 'manage'],
          documents: ['read', 'write', 'manage'],
          finance: ['read'],
          users: ['read'],
          roles: ['read'],
          settings: ['read'],
        })
      ),
      1
    );

    insertRole.run(
      'Project Lead',
      'project_lead',
      'Leads project execution, tasks, documents, and team coordination.',
      JSON.stringify(
        buildPermissions({
          overview: ['read'],
          analytics: ['read'],
          projects: ['read', 'write'],
          clients: ['read'],
          tasks: ['read', 'write', 'manage'],
          team: ['read'],
          messages: ['read', 'write'],
          documents: ['read', 'write'],
        })
      ),
      1
    );

    insertRole.run(
      'Content Editor',
      'content_editor',
      'Maintains public website copy, confirmed service descriptions, and published portfolio entries.',
      JSON.stringify(
        buildPermissions({
          overview: ['read'],
          content: ['read', 'write', 'manage'],
          services: ['read', 'write'],
          projects: ['read', 'write'],
          documents: ['read'],
        })
      ),
      1
    );

    insertRole.run(
      'Finance Officer',
      'finance_officer',
      'Oversees invoices, project budgets, expenses, and financial reporting.',
      JSON.stringify(
        buildPermissions({
          overview: ['read'],
          analytics: ['read'],
          reports: ['read', 'write'],
          clients: ['read'],
          projects: ['read'],
          finance: ['read', 'write', 'manage'],
          documents: ['read'],
        })
      ),
      1
    );
  }

  const contentRow = db.prepare("SELECT key FROM site_content WHERE key = 'main'").get();
  if (!contentRow) {
    db.prepare('INSERT INTO site_content (key, value_json) VALUES (?, ?)').run(
      'main',
      JSON.stringify(defaultEnglishSiteContent())
    );
  }

  const settingsRow = db.prepare("SELECT key FROM settings WHERE key = 'agency'").get();
  if (!settingsRow) {
    const defaultSettings: AgencySettings = {
      organizationName: 'DIGITIVA',
      officialSignature: 'BUILD YOUR FUTURE.',
      defaultCurrency: 'XOF',
      defaultTimezone: 'Africa/Lome',
      allowPublicContactForm: true,
      showUnconfirmedContactPlaceholders: true,
    };
    db.prepare('INSERT INTO settings (key, value_json) VALUES (?, ?)').run(
      'agency',
      JSON.stringify(defaultSettings)
    );
  }

  const serviceCount = db.prepare('SELECT COUNT(*) as c FROM services').get() as { c: number };
  if (serviceCount.c === 0) {
    const insertService = db.prepare(
      'INSERT INTO services (slug, name, description, deliverables_json, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const confirmedServices = [
      {
        slug: 'branding-graphic-design',
        name: 'Branding & Graphic Design',
        description:
          'Visual identity systems, logo design, editorial layouts, and brand guidelines tailored for clarity and recognition.',
        deliverables: ['Visual Identity Systems', 'Brand Guidelines', 'Print & Digital Collateral'],
        order: 1,
      },
      {
        slug: 'web-development',
        name: 'Web Development',
        description:
          'Responsive institutional websites, custom web platforms, and maintainable full-stack applications built for performance.',
        deliverables: ['Institutional Websites', 'Custom Web Applications', 'CMS & Back-Office Portals'],
        order: 2,
      },
      {
        slug: 'mobile-app-development',
        name: 'Mobile App Development',
        description:
          'Cross-platform and native mobile applications designed around practical workflows and reliable user experience.',
        deliverables: ['iOS & Android Apps', 'UI/UX Prototyping', 'API Integration'],
        order: 3,
      },
      {
        slug: 'it-solutions-consulting',
        name: 'IT Solutions & Consulting',
        description:
          'Technical architecture advisory, workflow digitization, and pragmatic IT tooling to streamline operations.',
        deliverables: ['Systems Architecture', 'Process Digitization', 'Technical Audits'],
        order: 4,
      },
      {
        slug: 'digital-marketing',
        name: 'Digital Marketing',
        description:
          'Structured digital acquisition campaigns, search visibility, and measurable audience growth programs.',
        deliverables: ['Campaign Management', 'SEO & Content Distribution', 'Performance Analytics'],
        order: 5,
      },
      {
        slug: 'communication-strategy',
        name: 'Communication & Strategy',
        description:
          'Institutional messaging, positioning frameworks, and multi-channel communication plans aligned with organizational goals.',
        deliverables: ['Communication Plans', 'Brand Positioning', 'Editorial Strategy'],
        order: 6,
      },
    ];

    for (const s of confirmedServices) {
      insertService.run(s.slug, s.name, s.description, JSON.stringify(s.deliverables), s.order, 1);
    }
  }

  const clientCount = db.prepare('SELECT COUNT(*) as c FROM clients').get() as { c: number };
  if (clientCount.c === 0) {
    const insertClient = db.prepare(
      'INSERT INTO clients (name, industry, contact_name, contact_email, phone, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    insertClient.run('Internal Studio Showcase', 'Sample Reference', 'DIGITIVA Editorial', 'editorial@digitiva.local', '', 'prospect', 'Placeholder client reference for wireframe showcase cards.');
    insertClient.run('Horizon Commerce Group', 'Retail & Distribution', 'Amina Mensah', 'a.mensah@horizon-example.com', '+228 90 11 22 33', 'active', 'Web platform and brand refresh engagement.');
    insertClient.run('Atelier Togo', 'Architecture & Design', 'Kofi Lawson', 'kofi@ateliertogo-example.com', '+228 91 44 55 66', 'active', 'Communication strategy and digital presence.');
  }

  const projectCount = db.prepare('SELECT COUNT(*) as c FROM projects').get() as { c: number };
  if (projectCount.c === 0) {
    const insertProject = db.prepare(`
      INSERT INTO projects (title, slug, service_id, client_id, summary, status, is_published, is_placeholder, image_url, budget, start_date, due_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertProject.run(
      '[Project title — Visual Identity System]',
      'wireframe-branding-showcase',
      1,
      1,
      'Wireframe showcase slot for Branding & Graphic Design. Replace with an approved DIGITIVA brand identity case study from the Back Office.',
      'completed',
      1,
      1,
      '/src/assets/images/project_branding_showcase_1797414273791.jpg',
      850000,
      '2026-01-15',
      '2026-03-01'
    );

    insertProject.run(
      '[Project title — Corporate Web Platform]',
      'wireframe-web-platform-showcase',
      2,
      1,
      'Wireframe showcase slot for Web Development. Replace with an approved web platform engagement when ready for public release.',
      'completed',
      1,
      1,
      '/src/assets/images/project_web_platform_1797414272589.jpg',
      1450000,
      '2026-02-01',
      '2026-04-15'
    );

    insertProject.run(
      '[Project title — Mobile Companion App]',
      'wireframe-mobile-app-showcase',
      3,
      1,
      'Wireframe showcase slot for Mobile App Development. Edit and publish real mobile deliverables from Projects Management.',
      'completed',
      1,
      1,
      '/src/assets/images/project_mobile_app_1797414273017.jpg',
      1800000,
      '2026-03-10',
      '2026-05-30'
    );

    insertProject.run(
      'Horizon Digital Portal Redesign',
      'horizon-digital-portal-redesign',
      2,
      2,
      'Custom institutional and partner portal architecture currently in active development (unpublished draft).',
      'in_progress',
      0,
      0,
      '/src/assets/images/project_web_platform_1797414272589.jpg',
      2100000,
      '2026-09-01',
      '2026-12-20'
    );

    insertProject.run(
      'Atelier Togo Launch Communication Plan',
      'atelier-togo-communication-plan',
      6,
      3,
      'Positioning framework, launch messaging, and multi-channel editorial roadmap.',
      'review',
      0,
      0,
      '/src/assets/images/project_branding_showcase_1797414273791.jpg',
      650000,
      '2026-10-05',
      '2026-12-10'
    );
  }

  const teamCount = db.prepare('SELECT COUNT(*) as c FROM team_members').get() as { c: number };
  if (teamCount.c === 0) {
    const insertMember = db.prepare(
      'INSERT INTO team_members (full_name, role_title, specialty, email, availability, allocation_percent) VALUES (?, ?, ?, ?, ?, ?)'
    );
    insertMember.run('Nadia Kodjo', 'Creative & Brand Lead', 'Branding & Graphic Design', 'nadia.kodjo@digitiva.local', 'available', 75);
    insertMember.run('Samuel Agbeko', 'Full-Stack Lead Developer', 'Web Development', 'samuel.agbeko@digitiva.local', 'busy', 90);
    insertMember.run('Clarisse Amegan', 'Mobile & UI Engineer', 'Mobile App Development', 'clarisse.amegan@digitiva.local', 'available', 60);
    insertMember.run('Yao Mensah', 'IT & Systems Consultant', 'IT Solutions & Consulting', 'yao.mensah@digitiva.local', 'available', 55);
    insertMember.run('Edem Koffi', 'Growth & Strategy Coordinator', 'Communication & Strategy', 'edem.koffi@digitiva.local', 'available', 65);
  }

  const taskCount = db.prepare('SELECT COUNT(*) as c FROM tasks').get() as { c: number };
  if (taskCount.c === 0) {
    const insertTask = db.prepare(
      'INSERT INTO tasks (title, project_id, assignee_id, priority, status, due_date, description) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    insertTask.run('Confirm official contact email & phone in Settings', 4, 5, 'high', 'todo', '2026-12-22', 'Verify public contact channels before launch sign-off.');
    insertTask.run('Replace wireframe project cards with approved client cases', 4, 1, 'medium', 'in_progress', '2026-12-24', 'Upload approved photography and project summaries.');
    insertTask.run('Finalize responsive QA on Horizon portal', 4, 2, 'high', 'review', '2026-12-19', 'Verify accessibility contrast and keyboard navigation.');
    insertTask.run('Deliver Atelier Togo communication playbook', 5, 5, 'medium', 'done', '2026-12-10', 'Final editorial framework approved internally.');
  }

  const msgCount = db.prepare('SELECT COUNT(*) as c FROM messages').get() as { c: number };
  if (msgCount.c === 0) {
    db.prepare(
      'INSERT INTO messages (full_name, email, subject, message, status, assigned_to, internal_notes) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'Marc-Antoine Dosseh',
      'mdosseh@example-partner.org',
      'Partnership inquiry for web & branding support',
      'Hello DIGITIVA team, we would like to discuss a visual identity refresh and institutional web platform for Q1.',
      'new',
      5,
      'Initial inbound inquiry awaiting discovery call scheduling.'
    );
  }

  const docCount = db.prepare('SELECT COUNT(*) as c FROM documents').get() as { c: number };
  if (docCount.c === 0) {
    const insertDoc = db.prepare(
      'INSERT INTO documents (title, category, project_id, file_ref, version, uploaded_by_name) VALUES (?, ?, ?, ?, ?, ?)'
    );
    insertDoc.run('DIGITIVA Brand Identity Guide', 'brand_guide', 1, 'DIGITIVA_Identite_Visuelle_et_Slogan.pdf', '2.1', 'Nadia Kodjo');
    insertDoc.run('Horizon Portal Technical Architecture', 'technical_spec', 4, 'horizon-architecture-v1.pdf', '1.2', 'Samuel Agbeko');
    insertDoc.run('Atelier Togo Communication Proposal', 'proposal', 5, 'atelier-togo-proposal.pdf', '1.0', 'Edem Koffi');
  }

  const finCount = db.prepare('SELECT COUNT(*) as c FROM financial_records').get() as { c: number };
  if (finCount.c === 0) {
    const insertFin = db.prepare(
      'INSERT INTO financial_records (reference_number, client_id, project_id, record_type, amount, currency, status, issued_date, due_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    insertFin.run('INV-2026-001', 2, 4, 'invoice', 1050000, 'XOF', 'paid', '2026-09-05', '2026-09-20', 'Horizon Portal — 50% mobilization deposit');
    insertFin.run('INV-2026-002', 2, 4, 'invoice', 1050000, 'XOF', 'pending', '2026-11-15', '2026-12-30', 'Horizon Portal — Delivery milestone');
    insertFin.run('INV-2026-003', 3, 5, 'invoice', 650000, 'XOF', 'paid', '2026-10-10', '2026-10-25', 'Atelier Togo — Communication strategy');
    insertFin.run('EXP-2026-014', null, 4, 'expense', 185000, 'XOF', 'paid', '2026-10-18', '2026-10-18', 'Cloud staging infrastructure & domain tooling');
  }

  const auditCount = db.prepare('SELECT COUNT(*) as c FROM audit_logs').get() as { c: number };
  if (auditCount.c === 0) {
    db.prepare(
      'INSERT INTO audit_logs (user_id, user_email, action, module, summary) VALUES (?, ?, ?, ?, ?)'
    ).run(null, 'system', 'INITIALIZE', 'settings', 'Initialized DIGITIVA database schema, confirmed 6 service poles, and RBAC roles.');
  }
}

function migrateBilingualContent(): void {
  // 1. Migrate site_content safely (preserve existing English 'main' as 'main_en' and seed 'main_fr')
  const mainRow = db.prepare("SELECT value_json FROM site_content WHERE key = 'main'").get() as
    | { value_json: string }
    | undefined;
  const enBase = mainRow ? (JSON.parse(mainRow.value_json) as SiteContent) : defaultEnglishSiteContent();

  if (!db.prepare("SELECT key FROM site_content WHERE key = 'main_en'").get()) {
    db.prepare('INSERT INTO site_content (key, value_json) VALUES (?, ?)').run(
      'main_en',
      JSON.stringify({
        ...defaultEnglishSiteContent(),
        ...enBase,
      })
    );
  }

  if (!db.prepare("SELECT key FROM site_content WHERE key = 'main_fr'").get()) {
    db.prepare('INSERT INTO site_content (key, value_json) VALUES (?, ?)').run(
      'main_fr',
      JSON.stringify(defaultFrenchSiteContent(enBase))
    );
  }

  // 2. Migrate services safely into service_translations without discarding any existing records
  const frenchServiceSeed: Record<
    string,
    { name: string; slug: string; description: string; deliverables: string[] }
  > = {
    'branding-graphic-design': {
      name: 'Branding & Design Graphique',
      slug: 'branding-design-graphique',
      description:
        'Systèmes d’identité visuelle, création de logotypes, mise en page éditoriale et chartes graphiques pensés pour la clarté et la reconnaissance.',
      deliverables: ['Identité visuelle', 'Charte graphique', 'Supports imprimés & digitaux'],
    },
    'web-development': {
      name: 'Développement Web',
      slug: 'developpement-web',
      description:
        'Sites web institutionnels responsives, plateformes web sur mesure et applications full-stack maintenables conçues pour la performance.',
      deliverables: ['Sites institutionnels', 'Applications web sur mesure', 'CMS & portails Back-office'],
    },
    'mobile-app-development': {
      name: 'Développement Mobile',
      slug: 'developpement-mobile',
      description:
        'Applications mobiles multiplateformes et natives conçues autour de parcours métiers concrets et d’une expérience fluide.',
      deliverables: ['Applications iOS & Android', 'Prototypage UI/UX', 'Intégration d’API'],
    },
    'it-solutions-consulting': {
      name: 'Solutions IT & Conseil',
      slug: 'solutions-it-conseil',
      description:
        'Conseil en architecture technique, digitalisation des processus et outils informatiques pragmatiques pour optimiser vos opérations.',
      deliverables: ['Architecture systèmes', 'Digitalisation de processus', 'Audits techniques'],
    },
    'digital-marketing': {
      name: 'Marketing Digital',
      slug: 'marketing-digital',
      description:
        'Campagnes d’acquisition structurées, visibilité sur les moteurs de recherche et programmes de croissance mesurables.',
      deliverables: ['Gestion de campagnes', 'SEO & diffusion de contenu', 'Analyse de performance'],
    },
    'communication-strategy': {
      name: 'Communication & Stratégie',
      slug: 'communication-strategie',
      description:
        'Discours institutionnel, positionnement de marque et plans de communication multicanaux alignés sur vos objectifs.',
      deliverables: ['Plans de communication', 'Positionnement de marque', 'Stratégie éditoriale'],
    },
  };

  const services = db.prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC').all() as Array<{
    id: number;
    slug: string;
    name: string;
    description: string;
    deliverables_json: string;
  }>;

  const insertServiceTrans = db.prepare(`
    INSERT OR IGNORE INTO service_translations
      (service_id, locale, name, slug, description, deliverables_json, meta_title, meta_description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const s of services) {
    insertServiceTrans.run(
      s.id,
      'en',
      s.name,
      s.slug,
      s.description,
      s.deliverables_json,
      `${s.name} — DIGITIVA`,
      s.description
    );

    const frSeed = frenchServiceSeed[s.slug];
    if (frSeed) {
      insertServiceTrans.run(
        s.id,
        'fr',
        frSeed.name,
        frSeed.slug,
        frSeed.description,
        JSON.stringify(frSeed.deliverables),
        `${frSeed.name} — DIGITIVA`,
        frSeed.description
      );
    }
  }

  // 3. Migrate projects safely into project_translations (preserve all existing rows, never invent translations for unknown projects)
  const frenchProjectSeed: Record<string, { title: string; slug: string; summary: string }> = {
    'wireframe-branding-showcase': {
      title: '[Titre du projet — Identité visuelle]',
      slug: 'maquette-identite-visuelle',
      summary:
        'Emplacement de maquette pour le pôle Branding & Design Graphique. À remplacer par une étude de cas approuvée depuis le Back-office.',
    },
    'wireframe-web-platform-showcase': {
      title: '[Titre du projet — Plateforme web institutionnelle]',
      slug: 'maquette-plateforme-web',
      summary:
        'Emplacement de maquette pour le pôle Développement Web. À remplacer par une réalisation web approuvée avant mise en ligne.',
    },
    'wireframe-mobile-app-showcase': {
      title: '[Titre du projet — Application mobile compagnon]',
      slug: 'maquette-application-mobile',
      summary:
        'Emplacement de maquette pour le pôle Développement Mobile. Modifiez et publiez vos réalisations mobiles depuis la gestion des projets.',
    },
    'horizon-digital-portal-redesign': {
      title: 'Refonte du portail digital Horizon',
      slug: 'refonte-portail-digital-horizon',
      summary:
        'Architecture sur mesure du portail institutionnel et partenaires actuellement en cours de développement (brouillon non publié).',
    },
    'atelier-togo-communication-plan': {
      title: 'Plan de communication de lancement Atelier Togo',
      slug: 'plan-communication-atelier-togo',
      summary:
        'Cadre de positionnement, messages clés de lancement et feuille de route éditoriale multicanale.',
    },
  };

  const projects = db.prepare('SELECT id, title, slug, summary FROM projects ORDER BY id ASC').all() as Array<{
    id: number;
    title: string;
    slug: string;
    summary: string;
  }>;

  const insertProjectTrans = db.prepare(`
    INSERT OR IGNORE INTO project_translations
      (project_id, locale, title, slug, summary, meta_title, meta_description)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of projects) {
    insertProjectTrans.run(
      p.id,
      'en',
      p.title,
      p.slug,
      p.summary,
      `${p.title} — DIGITIVA`,
      p.summary
    );

    const frSeed = frenchProjectSeed[p.slug];
    if (frSeed) {
      insertProjectTrans.run(
        p.id,
        'fr',
        frSeed.title,
        frSeed.slug,
        frSeed.summary,
        `${frSeed.title} — DIGITIVA`,
        frSeed.summary
      );
    }
  }
}

export function normalizeLocale(raw: unknown): Locale {
  return raw === 'en' ? 'en' : 'fr';
}

export function logAudit(
  userId: number | null,
  userEmail: string,
  action: string,
  module: ModuleId | 'auth',
  summary: string
): void {
  db.prepare(
    'INSERT INTO audit_logs (user_id, user_email, action, module, summary) VALUES (?, ?, ?, ?, ?)'
  ).run(userId, userEmail, action, module, summary);
}

export function hasPermission(
  permissions: RolePermissions,
  module: ModuleId,
  action: PermissionAction
): boolean {
  const list = permissions[module];
  if (!Array.isArray(list)) return false;
  if (list.includes('manage')) return true;
  if (action === 'read') return list.includes('read') || list.includes('write');
  return list.includes(action);
}
