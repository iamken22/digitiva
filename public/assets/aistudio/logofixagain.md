# DIGITIVA — Permanent Official Logo Configuration

## OBJECTIVE

Permanently eliminate the automatically generated or AI-created DIGITIVA logo from the application and establish the original logo supplied by the project owner as the ONLY default brand logo.

This must remain effective after:
- Application restarts.
- Development server restarts.
- Page refreshes.
- Production builds.
- Cache clearing.
- Deployment.

## 1. OFFICIAL LOGO

The logo supplied by the project owner is the authoritative brand asset.

Requirements:
- Use the exact supplied image.
- Preserve its original appearance.
- Never regenerate or recreate it.
- Never substitute it with an AI-generated logo.
- Never use a generic logo or placeholder.
- Do not generate a new logo when the asset is unavailable.

## 2. INVESTIGATE THE CURRENT IMPLEMENTATION

Before modifying anything, inspect the entire codebase.

Identify:
- All logo image files.
- All generated logo assets.
- All components referencing logos.
- Logo configuration files.
- Dynamic logo-generation logic.
- Default logo and fallback mechanisms.
- Database references to logo assets, if applicable.
- Build-time and runtime asset references.

Determine exactly why the generated logo returns after restarting the application.

Do not assume that replacing one image file is sufficient.

## 3. ESTABLISH ONE SOURCE OF TRUTH

Create or designate one permanent official logo asset location within the existing public assets directory.

Use the supplied logo as the default asset.

All components must reference this official asset through a centralized configuration or shared component.

The following must use the same official branding:
- Front Office header.
- Front Office footer.
- Mobile navigation.
- Back Office sidebar.
- Back Office login screen.
- Other branding components.

Use appropriate existing light and dark variants only if they were supplied.

## 4. REMOVE GENERATED LOGO REFERENCES

Remove obsolete generated-logo references from the application.

Specifically:
- Remove generated logo defaults.
- Remove unwanted generated logo fallbacks.
- Remove obsolete references in components.
- Remove obsolete logo configuration entries.
- Disable automatic logo regeneration for the website's brand identity.
- Remove unused generated logo assets after verifying they are not referenced elsewhere.

Do not delete unrelated images or user-uploaded media.

Do not delete the AI agent's general capabilities or unrelated project functionality.

## 5. PREVENT FUTURE REGENERATION

Establish a permanent project-level branding rule.

Add this rule to the appropriate project documentation or agent instructions:

"The official DIGITIVA logo supplied by the project owner is immutable and authoritative. Never generate, recreate, replace, or automatically substitute the logo. Always use the existing official logo asset. If the asset cannot be located, stop and report the issue instead of generating a replacement."

This rule must be followed during future development.

## 6. SECURITY RESTRICTIONS

This is a branding-only task.

Do not:
- Modify authentication logic.
- Modify Super Admin functionality.
- Modify database credentials.
- Modify `.env` files.
- Modify API keys or secrets.
- Change user roles or permissions.
- Disable security middleware.
- Change authorization policies.
- Introduce unnecessary external dependencies.

Preserve the existing Laravel architecture and security configuration.

## 7. TESTING

After implementation:

1. Start the application.
2. Verify the official logo appears.
3. Stop the application.
4. Restart the application.
5. Verify the official logo still appears.
6. Refresh the browser.
7. Test desktop, tablet and mobile layouts.
8. Verify the Back Office and Front Office.
9. Check browser console and network errors.
10. Verify no generated logo is being loaded as a fallback.

## 8. FINAL REPORT

Provide:
- The root cause of the problem.
- The generated logo references removed.
- The official logo asset location.
- All modified files.
- Any obsolete assets safely removed.
- Confirmation that the logo persists after restarting.
- Confirmation that authentication, database security and permissions remain unchanged.

## FINAL REQUIREMENT

Do not simply replace the displayed image.

Fix the underlying cause so the original DIGITIVA logo becomes the permanent default and the generated logo cannot unexpectedly return.

Inspect, implement, test and report the changes. Do not make unrelated modifications.