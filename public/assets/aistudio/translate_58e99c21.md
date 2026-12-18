# DIGITIVA — Bilingual Website Implementation Specification

**Project:** DIGITIVA Website  
**Feature:** Complete French / English Multilingual Integration  
**Framework:** Laravel 13  
**Stack:** PHP 8.3+ · Blade · Tailwind CSS · Alpine.js  
**Languages:** French (`fr`) and English (`en`)  
**Default language:** French  
**Scope:** Front Office and Back Office

---

# 1. PROJECT OBJECTIVE

Implement a complete bilingual system across the existing DIGITIVA website.

The website must support two languages:

- French (FR) — Default language.
- English (EN) — Secondary language.

The implementation must cover both the Front Office and Back Office, including interface translations, dynamic content, navigation, forms, notifications and SEO.

The most important visual requirement is to add a compact language-switching control in the Front Office navbar, immediately beside the existing **Start Project** button.

Visitors must be able to switch directly between French and English with one click.

The implementation must integrate into the existing application without rebuilding or redesigning it.

# 2. IMPORTANT DEVELOPMENT INSTRUCTIONS

Before writing any code, inspect the existing DIGITIVA project.

Understand:
- Current Laravel architecture.
- Existing routes and controllers.
- Front Office layouts and components.
- Back Office layouts and components.
- Current navbar implementation.
- Database structure and models.
- Authentication system.
- Existing design system.
- Responsive layouts.

Follow these rules:

1. Do not rebuild the existing website.
2. Do not replace the current technology stack.
3. Do not redesign the Front Office.
4. Preserve the existing Back Office design.
5. Preserve all existing branding, typography, colors, spacing, animations and layouts.
6. Do not modify the existing Start Project button.
7. Do not remove or overwrite existing functionality.
8. Do not delete existing database records.
9. Do not invent content or translations.
10. Reuse existing components and project conventions whenever possible.

The existing DIGITIVA Front Office is the primary visual reference.

If an architectural decision in this specification conflicts with the actual implementation, inspect the codebase and propose a compatible solution before making significant changes.

# 3. LANGUAGE SYSTEM

Configure the following languages:

| Language | Locale | Status |
|---|---|---|
| Français | fr | Default |
| English | en | Active |

French must be the default and fallback language.

Use Laravel's native localization functionality for fixed interface text.

Use database-backed translations for dynamic content managed through the Back Office.

# 4. FRONT OFFICE LANGUAGE SWITCHER

This is a key requirement.

## 4.1 Navbar placement

Add a language-switching control immediately beside the existing Start Project button.

The intended navbar arrangement is:

**Existing navigation links → Language toggle → Start Project button**

The existing Start Project button must retain:
- Its current position relative to the navbar.
- Its existing design.
- Its color.
- Its typography.
- Its animation and hover behavior.
- Its existing functionality.

The language switcher must not replace or visually compete with the primary CTA.

## 4.2 Language switcher design

Create a compact control containing:

- A small globe or language icon.
- The destination language code (`EN` or `FR`).

Expected behavior:

| Current language | Displayed control | Action |
|---|---|---|
| French | EN | Switch to English |
| English | FR | Switch to French |

Example:

French interface:

`[Globe Icon] EN   [Start Project]`

English interface:

`[Globe Icon] FR   [Start a Project]`

Use the existing icon library and styling conventions.

Do not introduce an unrelated design system.

Do not use a large dropdown menu. This should be a direct language toggle.

## 4.3 Functional requirements

When a visitor clicks the language control:

1. Identify the current language.
2. Determine the destination language.
3. Find the equivalent page in the destination language.
4. Redirect the visitor to that page.
5. Preserve the current page whenever an equivalent translation exists.
6. If an equivalent page is unavailable, redirect to the destination language homepage.

Examples:

`/fr/services` → `/en/services`

`/en/projects` → `/fr/realisations`

`/fr/blog/article-example` → corresponding English article, if available.

Never generate invalid URLs.

Never leave visitors on a broken page simply because a translation is missing.

## 4.4 Accessibility

The language switcher must:

- Be keyboard accessible.
- Have an accessible label.
- Have a visible focus state.
- Support mouse and touch interaction.
- Have an adequate touch target.
- Use semantic links when the destination URL is known.

Example accessible labels:

- Switch to English.
- Passer en français.

## 4.5 Mobile navigation

The language switcher must also be accessible in the mobile navigation.

Requirements:

- Preserve the existing mobile navigation design.
- Avoid horizontal overflow.
- Maintain adequate touch targets.
- Do not duplicate conflicting language controls.
- Ensure that switching languages works on mobile.

# 5. BACK OFFICE LANGUAGE CONTROL

The Back Office must also support French and English.

Add an appropriate language preference control in the existing Back Office header or settings area.

The administrator must be able to switch between:

- French administration interface.
- English administration interface.

Important:

The administrator's language preference must be independent of the public website language.

For example, an administrator should be able to manage content in French while visitors browse the public website in English.

Persist the administrator's preference in their profile if compatible with the existing user model. Otherwise, use a session preference.

# 6. LARAVEL LOCALIZATION ARCHITECTURE

Configure Laravel localization.

Recommended settings:

- Supported locales: `fr`, `en`.
- Default locale: `fr`.
- Fallback locale: `fr`.

Create organized translation files.

Suggested structure:

```text
lang/
├── fr/
│   ├── navigation.php
│   ├── common.php
│   ├── home.php
│   ├── services.php
│   ├── projects.php
│   ├── blog.php
│   ├── contact.php
│   ├── admin.php
│   ├── auth.php
│   └── validation.php
│
└── en/
    ├── navigation.php
    ├── common.php
    ├── home.php
    ├── services.php
    ├── projects.php
    ├── blog.php
    ├── contact.php
    ├── admin.php
    ├── auth.php
    └── validation.php
```

Use consistent translation keys in both languages.

Example:

French:

```php
return [
    'home' => 'Accueil',
    'about' => 'À propos',
    'services' => 'Nos services',
    'projects' => 'Nos réalisations',
    'contact' => 'Contact',
    'start_project' => 'Démarrer un projet',
];
```

English:

```php
return [
    'home' => 'Home',
    'about' => 'About Us',
    'services' => 'Our Services',
    'projects' => 'Our Projects',
    'contact' => 'Contact',
    'start_project' => 'Start a Project',
];
```

Replace relevant hardcoded interface strings in Blade templates with Laravel translation helpers.

Example:

```blade
{{ __('navigation.home') }}
```

Do not translate established brand names or slogans unless the existing brand guidelines explicitly require it.

Preserve:
- DIGITIVA
- BUILD YOUR FUTURE.

# 7. LANGUAGE ROUTING

Use language-prefixed URLs for the public website.

Examples:

```text
/fr
/en

/fr/services
/en/services

/fr/realisations
/en/projects

/fr/blog
/en/blog

/fr/contact
/en/contact
```

Inspect the existing route structure before implementing this.

Preserve existing route names and functionality where possible.

Implement locale middleware.

The middleware must:

1. Read the locale from the URL.
2. Validate that the locale is supported.
3. Set Laravel's application locale.
4. Set the fallback locale.
5. Maintain consistent locale handling across the request.

Only accept:

- `fr`
- `en`

The URL must be the authoritative language source for public pages.

Do not allow a session preference to silently override an explicit language prefix.

# 8. LANGUAGE SWITCHING LOGIC

Implement a reusable language-switching mechanism.

It must work on:

- Homepage.
- Services pages.
- Project pages.
- Blog pages.
- Contact pages.
- Academy pages.
- Other existing public routes.

For static pages, identify the corresponding route in the other language.

For dynamic content, identify the corresponding translated database record and translated slug.

If the equivalent translation does not exist, redirect to the appropriate language homepage.

Avoid duplicating language-switching logic in individual Blade templates.

Use a reusable component or service that fits the existing architecture.

# 9. DATABASE TRANSLATIONS

The Front Office contains dynamic content managed through the Back Office.

This content must also support French and English.

Inspect existing database tables before deciding how to implement translations.

Recommended translation-table architecture:

```text
services
├── id
├── image
├── status
├── sort_order
├── created_at
└── updated_at

service_translations
├── id
├── service_id
├── locale
├── title
├── slug
├── description
├── meta_title
├── meta_description
├── created_at
└── updated_at
```

Apply the same architecture to relevant modules:

- Services.
- Projects.
- Blog posts.
- Blog categories.
- Academy courses.
- Departments, where applicable.

Each translation must belong to a parent record.

Add appropriate foreign keys and unique constraints.

A content record must not have two translations for the same locale.

Do not duplicate shared information such as images, status, relationships or publication settings unless there is a clear reason.

# 10. EXISTING CONTENT MIGRATION

Before changing the database:

1. Inspect existing records.
2. Identify the language of existing content.
3. Prepare a safe migration plan.
4. Preserve existing records.
5. Create translation records for existing content where appropriate.
6. Do not invent English translations.
7. Mark missing translations as incomplete.

Do not assume all existing content is French without checking.

Migrations must preserve existing application functionality.

# 11. ELOQUENT TRANSLATION RELATIONSHIPS

Implement appropriate relationships between content models and translation models.

For example:

```php
public function translations()
{
    return $this->hasMany(ServiceTranslation::class);
}
```

Implement a reliable mechanism for retrieving the active translation.

Requirements:

- Retrieve the requested locale.
- Fall back to French when appropriate.
- Handle missing translations safely.
- Avoid unnecessary database queries.
- Use eager loading where appropriate.
- Preserve translated slugs.
- Prevent duplicate translated slugs within the relevant routing scope.

If the existing application already uses a translation package or reusable translation architecture, evaluate it before creating a new one.

# 12. BACK OFFICE CONTENT MANAGEMENT

Add bilingual editing capabilities to the existing content management modules.

For each applicable content type, administrators must be able to edit:

- French title.
- English title.
- French description.
- English description.
- French slug, where applicable.
- English slug, where applicable.
- French SEO title and description.
- English SEO title and description.

Use a clear language-tab interface.

Example:

`[ FRANÇAIS ] [ ENGLISH ]`

The administrator must be able to switch between languages without losing unsaved information.

Add translation completion indicators.

Suggested statuses:

| Status | Description |
|---|---|
| Complete | Required translations exist |
| Partial | One language is missing |
| Missing | No translation is available |
| Draft | Translation exists but is not published |

Do not automatically publish incomplete translations.

Keep the existing Back Office design and user permissions.

# 13. FRONT OFFICE TRANSLATION SCOPE

Translate all public-facing interface content.

This includes:

### Homepage
- Hero title.
- Hero description.
- CTA buttons.
- Section headings.
- Section descriptions.

### About
- Page title.
- Company description.
- Values.
- Mission and vision.

### Services
- Service titles.
- Descriptions.
- Supporting content.
- CTA labels.

### Projects
- Project titles.
- Descriptions.
- Categories.
- Project details.

### Blog
- Blog navigation.
- Categories.
- Article titles.
- Article descriptions.
- Article content.

### Academy
- Course titles.
- Course descriptions.
- Course details.

### Contact
- Form labels.
- Placeholders.
- Validation messages.
- Success messages.
- Error messages.

### Footer and Navigation
- Menu items.
- Links.
- Copyright information where language-dependent.
- Supporting text.

All fixed interface text must use Laravel translation files.

