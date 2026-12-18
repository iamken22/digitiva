export type Locale = 'fr' | 'en';

export type TranslationStatus = 'complete' | 'partial' | 'missing' | 'draft';

export type ModuleId =
  | 'overview'
  | 'analytics'
  | 'reports'
  | 'content'
  | 'services'
  | 'projects'
  | 'clients'
  | 'tasks'
  | 'team'
  | 'messages'
  | 'documents'
  | 'finance'
  | 'users'
  | 'roles'
  | 'settings';

export type PermissionAction = 'read' | 'write' | 'manage';

export type RolePermissions = Record<ModuleId, PermissionAction[]>;

export interface Role {
  id: number;
  name: string;
  slug: string;
  description: string;
  permissions: RolePermissions;
  isSystem: boolean;
  userCount?: number;
  createdAt: string;
}

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  roleId: number;
  roleName: string;
  roleSlug: string;
  permissions: RolePermissions;
  status: 'active' | 'inactive';
  department: string;
  title: string;
  preferredLocale: Locale;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface SiteContent {
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroImageUrl: string;
  whoEyebrow: string;
  whoHeadline: string;
  whoDescription: string;
  whoHighlights: Array<{ title: string; description: string }>;
  whoImageUrl: string;
  projectsEyebrow: string;
  projectsHeadline: string;
  projectsIntro: string;
  contactHeadline: string;
  contactIntro: string;
  contactLocation: string;
  contactLocationConfirmed: boolean;
  contactEmail: string;
  contactEmailConfirmed: boolean;
  contactPhone: string;
  contactPhoneConfirmed: boolean;
  socialLinks: {
    linkedin: string;
    instagram: string;
    facebook: string;
    x: string;
  };
  footerSignature: string;
  footerCopyrightYear: string;
  seoTitle?: string;
  seoDescription?: string;
}

export interface BilingualSiteContent {
  fr: SiteContent;
  en: SiteContent;
}

export interface ServiceTranslationFields {
  locale: Locale;
  name: string;
  slug: string;
  description: string;
  deliverables: string[];
  metaTitle: string;
  metaDescription: string;
}

export interface ServiceItem {
  id: number;
  slug: string;
  name: string;
  description: string;
  deliverables: string[];
  metaTitle?: string;
  metaDescription?: string;
  sortOrder: number;
  isActive: boolean;
  updatedAt: string;
  translationStatus?: TranslationStatus;
  translations?: Partial<Record<Locale, ServiceTranslationFields>>;
}

export interface ProjectTranslationFields {
  locale: Locale;
  title: string;
  slug: string;
  summary: string;
  metaTitle: string;
  metaDescription: string;
}

export interface ProjectItem {
  id: number;
  title: string;
  slug: string;
  alternateSlugs?: Partial<Record<Locale, string>>;
  serviceId: number;
  serviceName: string;
  clientId: number | null;
  clientName: string | null;
  summary: string;
  metaTitle?: string;
  metaDescription?: string;
  status: 'planning' | 'in_progress' | 'review' | 'completed';
  isPublished: boolean;
  isPlaceholder: boolean;
  imageUrl: string;
  budget: number;
  startDate: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
  translationStatus?: TranslationStatus;
  translations?: Partial<Record<Locale, ProjectTranslationFields>>;
}

export interface ClientItem {
  id: number;
  name: string;
  industry: string;
  contactName: string;
  contactEmail: string;
  phone: string;
  status: 'active' | 'prospect' | 'archived';
  notes: string;
  projectCount?: number;
  createdAt: string;
}

export interface TeamMember {
  id: number;
  fullName: string;
  roleTitle: string;
  specialty: string;
  email: string;
  availability: 'available' | 'busy' | 'leave';
  allocationPercent: number;
  createdAt: string;
}

export interface TaskItem {
  id: number;
  title: string;
  projectId: number | null;
  projectTitle: string | null;
  assigneeId: number | null;
  assigneeName: string | null;
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'in_progress' | 'review' | 'done';
  dueDate: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactMessage {
  id: number;
  fullName: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'in_review' | 'responded' | 'archived';
  assignedTo: number | null;
  assignedName: string | null;
  internalNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentItem {
  id: number;
  title: string;
  category: 'proposal' | 'contract' | 'brand_guide' | 'technical_spec' | 'report';
  projectId: number | null;
  projectTitle: string | null;
  fileRef: string;
  version: string;
  uploadedByName: string;
  createdAt: string;
}

export interface FinancialRecord {
  id: number;
  referenceNumber: string;
  clientId: number | null;
  clientName: string | null;
  projectId: number | null;
  projectTitle: string | null;
  recordType: 'invoice' | 'expense';
  amount: number;
  currency: string;
  status: 'paid' | 'pending' | 'overdue' | 'draft';
  issuedDate: string;
  dueDate: string;
  notes: string;
  createdAt: string;
}

export interface AuditLogItem {
  id: number;
  userId: number | null;
  userEmail: string;
  action: string;
  module: string;
  summary: string;
  createdAt: string;
}

export interface AgencySettings {
  organizationName: string;
  officialSignature: string;
  defaultCurrency: 'XOF' | 'EUR' | 'USD';
  defaultTimezone: string;
  allowPublicContactForm: boolean;
  showUnconfirmedContactPlaceholders: boolean;
  logoUrl?: string | null;
}

export interface PublicSiteData {
  locale: Locale;
  content: SiteContent;
  services: ServiceItem[];
  projects: ProjectItem[];
  settings: Pick<
    AgencySettings,
    'organizationName' | 'officialSignature' | 'allowPublicContactForm' | 'showUnconfirmedContactPlaceholders' | 'logoUrl'
  >;
}
