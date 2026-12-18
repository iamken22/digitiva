import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db, hasPermission, normalizeLocale } from './db.ts';
import type { AuthUser, ModuleId, PermissionAction, RolePermissions } from '../src/types/digitiva.ts';

const SESSION_TTL_HOURS = 24;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function hashToken(rawToken: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(rawToken).digest('hex');
}

export function createSession(userId: number): string {
  const nowIso = new Date().toISOString();
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(nowIso);
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 3600 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)').run(
    userId,
    tokenHash,
    expiresAt
  );
  return `${userId}.${rawToken}`;
}

export function revokeSession(bearerToken: string): void {
  const dotIdx = bearerToken.indexOf('.');
  if (dotIdx <= 0) return;
  const rawToken = bearerToken.slice(dotIdx + 1);
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function getAuthUserFromToken(bearerToken: string): AuthUser | null {
  const dotIdx = bearerToken.indexOf('.');
  if (dotIdx <= 0) return null;
  const userIdStr = bearerToken.slice(0, dotIdx);
  const rawToken = bearerToken.slice(dotIdx + 1);
  const userId = Number(userIdStr);
  if (!Number.isInteger(userId) || userId <= 0 || !rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.role_id,
        u.status,
        u.department,
        u.title,
        u.preferred_locale,
        u.created_at,
        u.last_login_at,
        r.name AS role_name,
        r.slug AS role_slug,
        r.permissions_json,
        s.expires_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      JOIN roles r ON r.id = u.role_id
      WHERE s.token_hash = ? AND u.id = ? AND u.status = 'active'`
    )
    .get(tokenHash, userId) as
    | {
        id: number;
        full_name: string;
        email: string;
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
        expires_at: string;
      }
    | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  let permissions: RolePermissions;
  try {
    permissions = JSON.parse(row.permissions_json) as RolePermissions;
  } catch {
    return null;
  }

  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    roleId: row.role_id,
    roleName: row.role_name,
    roleSlug: row.role_slug,
    permissions,
    status: row.status,
    department: row.department,
    title: row.title,
    preferredLocale: normalizeLocale(row.preferred_locale),
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

export interface AuthedRequest extends Request {
  authUser?: AuthUser;
  authToken?: string;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const user = getAuthUserFromToken(token);
  if (!user) {
    res.status(401).json({ error: 'Session expired or invalid.' });
    return;
  }
  req.authUser = user;
  req.authToken = token;
  next();
}

export function requirePermission(module: ModuleId, action: PermissionAction) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!hasPermission(req.authUser.permissions, module, action)) {
      res.status(403).json({ error: `Insufficient permissions for ${module} (${action}).` });
      return;
    }
    next();
  };
}
