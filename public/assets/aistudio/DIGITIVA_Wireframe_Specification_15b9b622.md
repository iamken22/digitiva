# DIGITIVA --- Website Wireframe Specification

> **Project:** DIGITIVA institutional website\
> **Brand signature:** BUILD YOUR FUTURE.\
> **Document purpose:** High-fidelity, responsive, one-page website
> wireframe\
> **Visual direction:** Corporate & Professional\
> **Primary audience:** Businesses, organisations, entrepreneurs and
> potential partners\
> **Location context:** Lomé, Togo (display only if confirmed as the
> agency's public contact location)

------------------------------------------------------------------------

## 1. Project overview

Design a professional one-page website for **DIGITIVA**, a
multidisciplinary Junior Enterprise. The website must present the
organisation, communicate its services, showcase selected projects and
make it easy for prospective clients or partners to contact the team.

The experience must feel: - Professional, credible and approachable. -
Contemporary and technology-aware without looking like a generic
technology template. - Clear, structured and easy to navigate. -
Consistent with the supplied DIGITIVA logo and official brand identity.

### Core brand content

-   **Brand name:** DIGITIVA
-   **Official signature:** BUILD YOUR FUTURE.
-   **Positioning:** Innovation, communication, technology and business
    development.
-   **Brand promise:** Transform ideas into solutions and ambitions into
    opportunities.
-   **Tone of voice:** Professional, dynamic, collaborative, accessible
    and solution-oriented.

Use the official name and signature exactly as written. Do not invent a
new slogan or alter the logo.

## Confirmed service offering

Showcase the following six service areas throughout the website, especially in the Our Projects section and supporting content:

1. Branding & Graphic Design
2. Web Development
3. Mobile App Development
4. IT Solutions & Consulting
5. Digital Marketing
6. Communication & Strategy

Use these exact service names. Do not add additional service categories or imply capabilities beyond these confirmed areas.

## 2. Scope and information architecture

Build one continuous, vertically scrolling page with anchor navigation.
Keep the four main content sections in this order:

1.  Homepage / Hero
2.  Who We Are
3.  Our Projects
4.  Contact Us

The header and footer are persistent structural elements, not additional
content sections.

### Header navigation

-   DIGITIVA logo at the left.
-   Navigation links: Home, Who We Are, Our Projects, Contact.
-   Primary header CTA: **Start a Project** or **Contact Us**; link to
    the Contact section.
-   Use a clean desktop navigation row.
-   On mobile, use a compact menu button and an accessible dropdown or
    drawer.
-   The header may become sticky after scrolling, provided it does not
    obscure section headings or anchor targets.

### Footer

-   DIGITIVA logo.
-   Official signature: BUILD YOUR FUTURE.
-   Copyright line: `© [YEAR] DIGITIVA. All rights reserved.`
-   Social media links/icons, using only verified official profile URLs.
-   Keep the footer concise and visually consistent with the brand.

Do not add a project assignment form, internal dashboard, staff
allocation workflow, client portal, pricing page or other unrequested
functionality.

## 3. Brand assets and visual identity

### Logo asset

Use the supplied file:

-   `digitiva-complet-bicolore.svg`

Implementation rules: - Preserve the logo's original proportions and
colours. - Do not stretch, crop, recolour, rotate or redraw it. - Prefer
a white or very light background behind the full-colour logo. - Maintain
clear space around the logo. - Do not add shadows, outlines or
decorative effects that reduce recognition. - Place the official
signature close to the brand name where appropriate, without treating it
as a service description.

### Official colour palette

Use the selected DIGITIVA identity palette from the supplied identity
guide:

  Role            Colour                        Hex
  --------------- ----------------------------- -----------
  Brand green     Primary brand green           `#26733F`
  Accent yellow   Brand accent                  `#F9CF00`
  Deep green      Strong text / dark surfaces   `#17251B`
  Pale green      Soft background               `#F3F7F1`
  White           Main light surface            `#FFFFFF`

The separate `F_Palette.pdf` contains a different set of colours. It is
not the selected palette for this specification.

### 60--30--10 colour distribution

Apply the 60--30--10 rule consistently across the complete page:

-   **60% --- dominant canvas:** white `#FFFFFF` and pale green
    `#F3F7F1` for the main page background, breathing space and light
    section surfaces.
-   **30% --- brand and supporting surfaces:** brand green `#26733F` and
    deep green `#17251B` for the header/footer treatment, selected
    section backgrounds, headings, body text, borders and supporting UI
    elements.
-   **10% --- accent:** yellow `#F9CF00` for primary CTA emphasis, small
    highlights, active navigation details, key labels and selected
    graphic details.

The green must remain the recognisable brand colour throughout the page.
Yellow is an accent, not a large background colour. Keep body text
highly legible and avoid placing small yellow text on white.

Suggested practical use: - Main page canvas: `#FFFFFF`. - Alternating
soft section surface: `#F3F7F1`. - Strong headings: `#17251B`. - Brand
buttons, links and selected visual blocks: `#26733F`. - CTA highlight
and small emphasis: `#F9CF00`. - Footer: `#17251B` with white text and
restrained yellow details.

Do not introduce additional decorative colours unless required for
accessible form states or project imagery.

## 4. Typography system

Use only these two font families:

-   **Headings:** Space Grotesk, Bold (700).
-   **Body and interface text:** Inter, Regular (400).

Use the following exact desktop type scale:

  Style   Font              Weight   Size Typical use
  ------- --------------- -------- ------ -------------------------------
  H1      Space Grotesk        700   64px Hero headline
  H2      Space Grotesk        700   40px Main section headings
  H3      Space Grotesk        700   28px Subheadings / card titles
  Body    Inter                400   18px Paragraphs and main body copy
  Small   Inter                400   14px Captions, labels, metadata

### Typography rules

-   Keep heading hierarchy consistent; do not skip levels for visual
    styling.
-   Use sentence case for headings unless the brand name or signature
    requires its supplied casing.
-   Use comfortable line-height: approximately 1.05--1.15 for large
    headings, 1.2--1.3 for H2/H3, and 1.5--1.7 for body copy.
-   Keep paragraph line lengths readable; avoid very wide text blocks.
-   Use bold weights sparingly in body copy. The specified body face is
    Inter Regular.
-   Load Space Grotesk and Inter reliably, with sensible sans-serif
    fallbacks.
-   Do not use additional display fonts.

### Responsive type behaviour

The specified sizes are desktop reference sizes. Scale them down on
smaller screens while preserving hierarchy:

  Style     Desktop   Tablet     Mobile
  ------- --------- -------- ----------
  H1           64px     48px   38--40px
  H2           40px     34px   30--32px
  H3           28px     24px       22px
  Body         18px     17px       16px
  Small        14px     14px       14px

Use fluid sizing where appropriate, but do not allow headings to
overflow or become cramped.

## 5. Layout, spacing and components

### Overall layout

-   Design mobile-first, then scale up to tablet and desktop.
-   Use a centred content container with a consistent maximum width
    (approximately 1200px).
-   Use a 12-column desktop grid where useful.
-   Keep section content aligned to the same horizontal container.
-   Use generous whitespace and clear separation between sections.
-   Use consistent corner radii and restrained borders.
-   Avoid excessive shadows, gradients, glassmorphism and decorative
    effects; the direction is corporate and professional.
-   Keep imagery purposeful and relevant to the section.

### Spacing scale

Use a consistent spacing system based on 8px:

`8, 16, 24, 32, 48, 64, 80, 96px`

Suggested section padding: - Desktop: 80--96px top and bottom. - Tablet:
64--80px top and bottom. - Mobile: 48--64px top and bottom.

### Buttons

Primary CTA: - Brand green background `#26733F` or an approved yellow
accent treatment where contrast is sufficient. - Use a clear, concise
label. - Comfortable click/tap area (minimum 44px high). - Visible
hover, focus, active and disabled states. - Use consistent radius and
padding across the site.

Secondary CTA: - Transparent or light background with a green
border/text treatment. - Must remain visually secondary to the primary
CTA.

### Icons

-   Use a consistent simple line-icon style.
-   Icons must support meaning rather than act as decoration.
-   Use accessible labels for icon-only links and controls.

## 6. Section 01 --- Homepage / Hero

### Purpose

Immediately communicate what DIGITIVA is, what value it offers and what
visitors should do next.

### Structure

-   Full-width hero with a large background image.
-   Header sits at the top of the page.
-   Text content is positioned over the image or in a clearly defined
    overlay area.
-   Include a small introductory eyebrow label if useful.
-   Main H1: a strong, concise statement about building brands, digital
    solutions and business futures.
-   Supporting subheadline: one or two short sentences explaining how
    DIGITIVA helps organisations through creativity, communication and
    technology.
-   Primary CTA: **Start a Project** or **Contact Us**, linking to the
    Contact section.
-   Optional secondary text link: **Explore Our Work**, linking to Our
    Projects.

### Image direction

Choose a professional, authentic image connected to collaboration,
creative work, technology or business problem-solving. Avoid generic
stock imagery that feels unrelated to the organisation.

### Visual treatment

-   Ensure sufficient contrast between text and image using a restrained
    dark overlay if needed.
-   Preserve the green/yellow brand identity in CTA and small details.
-   Keep the H1 visually dominant.
-   Avoid placing important text over a visually busy part of the image.

### Responsive behaviour

-   Desktop: wide hero with text aligned to the left and a strong image
    composition.
-   Tablet: reduce headline size and preserve comfortable text width.
-   Mobile: stack content naturally, use a suitable image crop or a
    shorter hero image, and make CTA buttons easy to tap.

## 7. Section 02 --- Who We Are

### Purpose

Introduce DIGITIVA, explain its multidisciplinary nature and communicate
its mission and approach.

### Structure

Use a two-column layout: - One side: a relevant image representing
teamwork, creativity, technology or collaborative work. - Other side:
section eyebrow, H2 heading, introductory paragraph and supporting copy.

### Content guidance

Use the supplied institutional description as the source for the
introduction:

DIGITIVA is a multidisciplinary Junior Enterprise that brings together
the talents, creativity and technological skills of young students to
support organisations with communication, visibility, innovation and
development challenges. Through a collaborative, solution-oriented
approach, DIGITIVA transforms ideas into concrete outcomes and helps
reveal the potential of brands and organisations.

The copy may be shortened for web readability, but must preserve this
meaning. Do not invent years of experience, client numbers, awards,
certifications or performance claims.

### Supporting highlights

Present three concise value highlights, based on the identity guide: -
**Creativity** --- ideas developed into meaningful solutions. -
**Technology** --- technological skills applied to practical needs. -
**Collaboration** --- a collective, solution-oriented approach.

These are communication themes, not claims of specific qualifications.

### Visual treatment

-   Use a balanced image/text split.
-   Keep text readable and avoid overlong paragraphs.
-   Use green for heading accents or small visual markers.
-   Use pale green or white as the section surface.
-   Do not add unsupported statistics or testimonial quotes.

### Responsive behaviour

-   Desktop: image and text side by side.
-   Mobile: stack image and text vertically; keep the heading and
    introductory paragraph near the top of the section.

## 8. Section 03 --- Our Projects

### Purpose

Demonstrate DIGITIVA's work through a clear, visual portfolio.

### Structure

-   Section eyebrow: **OUR PROJECTS**.
-   H2: **Selected Projects** or **Our Work**.
-   Short introduction explaining that the section presents selected
    work and solutions.
-   Project gallery using a consistent card grid.
-   Each project card may contain:
    -   Project image or thumbnail.
    -   Project title.
    -   Service/category label.
    -   Short description, if approved content is available.
    -   Optional **View Project** link, only when a real project detail
        page or destination exists.

### Project categories

Use categories relevant to the six confirmed service areas: - Branding &
Graphic Design - Web Development - Mobile App Development - IT Solutions
& Consulting - Digital Marketing - Communication & Strategy

### Content integrity

-   Use real DIGITIVA projects and approved images when available.
-   Do not invent client names, project outcomes, metrics or case
    studies.
-   If project content has not yet been supplied, use clearly labelled
    wireframe placeholders such as `[Project image]`, `[Project title]`
    and `[Project category]`.
-   Do not present placeholder projects as completed client work.

### Visual treatment

-   Use a clean, aligned card grid with consistent image ratios.
-   Keep card titles at H3 or an appropriately reduced card-heading
    size.
-   Use subtle borders or restrained shadows.
-   Keep category labels visually secondary.
-   Avoid excessive animation or complex carousels.

### Responsive behaviour

-   Desktop: three cards per row where content permits.
-   Tablet: two cards per row.
-   Mobile: one card per row, with comfortable spacing and readable
    text.

## 9. Section 04 --- Contact Us

### Purpose

Make it straightforward for prospective clients, partners and visitors
to contact DIGITIVA.

### Structure

Use a two-column desktop layout:

**Column A --- Contact information** - H2: **Let's Build Something
Together** or **Contact Us**. - Short invitation to discuss a project or
ask a question. - Location/address, only when the official public
address is confirmed. - Official email address, once supplied. -
Official phone number, once supplied. - Social media links, using
verified official profiles only.

**Column B --- Contact form**

Recommended fields: 1. Full Name --- required. 2. Email Address ---
required. 3. Subject --- required. 4. Message --- required. 5. Submit
button --- **Send Message**.

Form requirements: - Clearly identify required fields. - Include
appropriate input labels; do not rely only on placeholders. - Validate
email format and required fields. - Show a clear success message after
successful submission. - Show useful error messages if submission
fails. - Include keyboard focus states and accessible field
descriptions. - Connect the form to a real submission endpoint before
launch. A visual wireframe alone does not send messages. - Do not add a
project assignment form or automatic team assignment functionality.

### Social media

-   Display only the social platforms on which DIGITIVA has official
    accounts.
-   Use recognisable, consistent icons.
-   Ensure each icon links to the correct verified profile.
-   Do not invent usernames or profile URLs.

### Responsive behaviour

-   Desktop: contact information and form side by side.
-   Mobile: stack contact information first, then the form.
-   Form controls must be full-width and easy to use on touch screens.

## 10. Footer

### Content

-   DIGITIVA logo.
-   Official signature: **BUILD YOUR FUTURE.**
-   Copyright: `© [YEAR] DIGITIVA. All rights reserved.`
-   Social media links using verified URLs.

### Visual treatment

-   Use deep green `#17251B` as the footer background.
-   Use white for readable text and restrained yellow `#F9CF00` accents.
-   Keep the footer simple, compact and consistent with the header.

## 11. Responsive design requirements

The page must work across: - Large desktop screens. - Standard laptop
screens. - Tablets. - Mobile phones.

Requirements: - No horizontal overflow. - No clipped headings or
buttons. - Navigation remains usable at every breakpoint. - Images crop
intentionally and maintain appropriate aspect ratios. - Cards reflow
cleanly. - Contact form fields remain readable and tappable. - Maintain
sufficient spacing and readable line lengths. - Respect reduced-motion
preferences if motion is added.

## 12. Interaction and motion

Keep interactions subtle and purposeful: - Smooth scrolling for anchor
navigation. - Clear hover and keyboard-focus states for links and
buttons. - Lightweight image or card hover treatment. - Mobile
navigation opens and closes accessibly. - Form validation and submission
feedback. - Avoid motion that distracts from the content or slows the
page. - Do not make essential information available only through hover
or animation.

## 13. Accessibility and usability

-   Use semantic page landmarks: header, nav, main, section and footer.
-   Use one H1 for the page; use H2 for the four main sections and H3
    for relevant subsections/cards.
-   Provide meaningful alt text for informative images; use empty alt
    text for purely decorative images.
-   Ensure text/background contrast is sufficient.
-   Do not use yellow as small text on white.
-   Make all navigation and form controls keyboard accessible.
-   Provide visible focus indicators.
-   Give form inputs persistent labels and clear error messages.
-   Use descriptive link text.

## 14. Content and asset checklist

The following items must be supplied or verified before the site is
considered launch-ready:

  --------------------------------------------------------------------------------
  Asset / information                 Status
  ----------------------------------- --------------------------------------------
  Official DIGITIVA SVG logo          Supplied: `digitiva-complet-bicolore.svg`

  Brand identity guide                Supplied:
                                      `DIGITIVA_Identite_Visuelle_et_Slogan.pdf`

  Selected colour palette             Confirmed: DIGITIVA palette

  Hero background image               To be supplied or selected

  Who We Are image                    To be supplied or selected

  Real project images and             To be supplied
  descriptions                        

  Official contact email              To be confirmed

  Official phone number               To be confirmed

  Public business address             To be confirmed

  Official social media URLs          To be confirmed

  Contact form submission destination To be configured
  --------------------------------------------------------------------------------

Do not fabricate missing information. Use clearly marked placeholders
until verified details are provided.

## 15. Design acceptance checklist

The wireframe is ready for review when:

-   [ ] The page follows the one-page structure and the four requested
    sections.
-   [ ] Header contains the logo and anchor navigation.
-   [ ] Hero includes a background image, H1, subheadline and CTA.
-   [ ] Who We Are uses an image/text split layout.
-   [ ] Our Projects presents a consistent portfolio grid.
-   [ ] Contact Us includes contact details, social links and a contact
    form.
-   [ ] Footer includes the logo, signature/social links and copyright.
-   [ ] The supplied DIGITIVA logo is used without modification.
-   [ ] The selected palette follows the 60--30--10 distribution.
-   [ ] Space Grotesk Bold is used for headings.
-   [ ] Inter Regular is used for body copy.
-   [ ] The specified type scale is respected on desktop.
-   [ ] Responsive layouts are defined for tablet and mobile.
-   [ ] No project assignment form or internal management dashboard is
    included.
-   [ ] Missing facts and assets are represented as placeholders, not
    invented content.

------------------------------------------------------------------------

## Final instruction to the designer / implementation agent

Create a **high-fidelity, corporate and professional, responsive
one-page wireframe for DIGITIVA** using this specification as the source
of truth.

Prioritise visual hierarchy, brand consistency, clear content structure,
usability and responsive behaviour. Use the supplied logo and official
brand identity. Preserve the exact brand name and signature. Do not add
unrequested sections or features. Where content or assets are missing,
use explicit placeholders and identify them for later replacement.

The deliverable at this stage is the website **wireframe/design**, not a
fully functional backend or project management application.
