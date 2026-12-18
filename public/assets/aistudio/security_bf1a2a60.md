# DIGITIVA — GitHub Security Hardening & Safe Repository Preparation

**Project:** DIGITIVA Website & Back Office  
**Architecture:** React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · Node.js 22 · Express · SQLite  
**Objective:** Secure the project before publishing its source code to GitHub.

---

## 1. Main Objective

Audit and secure the existing DIGITIVA project before its first GitHub upload.

The objective is to ensure that:

- Database contents remain private.
- Existing database information is preserved through a secure backup.
- Session tokens and authentication credentials are never exposed.
- Password hashes and secret phrases remain protected.
- Encryption keys and API credentials remain private.
- `.env` and local configuration files are excluded from Git.
- The `.gitignore` follows the actual Node.js, React, TypeScript and SQLite architecture.
- Application source code, database schema, migrations, initialization scripts and documentation remain available in the repository.

**IMPORTANT:** Do not rebuild the application, replace its architecture, delete existing data or modify working application functionality unnecessarily.

Perform a security audit first, then implement the necessary corrections.

---

## 2. Protect the Existing SQLite Database

The application uses an embedded SQLite database located at:

`data/digitiva.db`

This database may contain:

- Administrator accounts.
- User accounts.
- Password hashes and salts.
- Authentication sessions.
- CMS content.
- Website translations.
- Services and portfolio projects.
- Operations and governance information.
- Other application records.

### 2.1 Create a secure database backup

Before excluding the database from Git:

1. Locate the actual SQLite database.
2. Check whether SQLite WAL mode is enabled.
3. Create a consistent backup using SQLite's backup mechanism or another safe SQLite-supported method.
4. Do not simply copy a live database file if uncheckpointed WAL transactions could be lost.
5. Store the backup outside the project directory and outside the Git repository.
6. Use a timestamped backup filename.
7. Restrict backup permissions to the current operating-system user.
8. Verify that the backup can be opened.
9. Run SQLite integrity checks on the backup.
10. Compare its schema and important table row counts with the original.

Suggested backup location:

`~/DIGITIVA_SECURE_BACKUPS/`

Suggested filename:

`digitiva_backup_YYYY-MM-DD_HH-MM-SS.db`

On Linux, use restrictive directory and file permissions, such as `700` for the backup directory and `600` for the backup file.

Never display database credentials, password hashes, session tokens or private user information in terminal output or reports.

### 2.2 Preserve database integrity

The backup must preserve:

- All existing tables.
- All existing records.
- Relationships and foreign keys.
- Indexes.
- Triggers.
- Database schema.
- Existing application content.

Run:

`PRAGMA integrity_check;`

The expected result is:

`ok`

Also check foreign-key consistency where applicable.

### 2.3 Protect the original database

After creating and verifying the backup:

- Keep the original database in its existing location.
- Do not delete or empty it.
- Do not reset administrator accounts.
- Do not recreate the database unnecessarily.
- Do not replace production or development records with sample data.
- Do not change the application's database path unless strictly necessary.

The original database must continue working locally.

---

## 3. Protect Authentication and Sensitive Information

Review the complete authentication implementation.

The application uses:

- Custom scrypt password hashing.
- Session-based Bearer authentication.
- Role-Based Access Control (RBAC).
- Administrator setup functionality.

### 3.1 Password security

Verify that:

- Passwords are never stored in plaintext.
- Passwords are never written to logs.
- Passwords are never returned by REST API endpoints.
- Password hashes are not exposed in frontend responses.
- Password hashes are not included in documentation or debugging output.
- Password verification uses the existing secure scrypt implementation.

Preserve the existing password hashing algorithm unless an independently justified security improvement is required.

### 3.2 Session token security

Inspect the session management implementation.

Ensure that:

- Session tokens are generated using cryptographically secure randomness.
- Raw session tokens are never stored in logs.
- Tokens are never included in URLs.
- Tokens are never committed to Git.
- Authentication responses expose only the information required by the client.
- Session expiration is enforced.
- Logout invalidates the corresponding session.
- Expired sessions cannot authorize requests.

Where compatible with the current authentication architecture, store a cryptographic hash of session tokens rather than reusable raw tokens.

Do not break the existing authentication flow or invalidate active sessions unnecessarily.

### 3.3 Administrator setup secrets

Inspect all administrator initialization and setup mechanisms.

Protect:

- Administrator setup codes.
- Secret phrases.
- Bootstrap credentials.
- Temporary passwords.
- Administrative access tokens.
- Authentication secrets.

These values must come from secure environment variables or another appropriate secret-management mechanism.

Never hardcode production secrets into TypeScript, JavaScript, frontend components, HTML, documentation or Git-tracked configuration files.

Do not expose setup secrets through public endpoints or frontend bundles.

### 3.4 Encryption keys

Ensure that:

- Encryption keys are stored outside the source code.
- Private cryptographic keys are not committed.
- Keys are not written to logs.
- Keys are not returned through API responses.
- Secret values are not exposed through