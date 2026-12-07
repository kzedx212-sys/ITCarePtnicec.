import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { technicians, users } from '../db/schema.ts';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : EPHEMERAL_SECRET;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHash, 'hex');
  if (derived.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derived, originalBuf);
}

interface SessionPayload {
  uid: string;
  email: string;
  exp: number;
}

export function signSessionToken(uid: string, email: string): string {
  const payload: SessionPayload = {
    uid,
    email,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `itc.${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  if (!token.startsWith('itc.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (!parsed.uid || !parsed.email || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export type SafeUser = Omit<typeof users.$inferSelect, 'passwordHash'> & {
  technicianProfile?: typeof technicians.$inferSelect | null;
};

export interface AuthRequest extends Request {
  dbUser?: SafeUser;
  authUid?: string;
}

const INITIAL_ADMIN_EMAIL = 'kzedx212@gmail.com';

export async function getOrCreateGoogleUser(params: {
  uid: string;
  email: string;
  name?: string;
  picture?: string;
}): Promise<SafeUser> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const isInitialAdmin = normalizedEmail === INITIAL_ADMIN_EMAIL;

  // Check if a seeded user already exists by email
  const existingByEmail = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  let userRow: typeof users.$inferSelect;

  if (existingByEmail.length > 0) {
    const existing = existingByEmail[0];
    const [updated] = await db
      .update(users)
      .set({
        uid: params.uid,
        avatarUrl: params.picture || existing.avatarUrl,
        role: isInitialAdmin ? 'ADMIN' : existing.role,
        updatedAt: new Date(),
      })
      .where(eq(users.id, existing.id))
      .returning();
    userRow = updated;
  } else {
    const [inserted] = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: normalizedEmail,
        fullName: params.name?.trim() || normalizedEmail.split('@')[0],
        role: isInitialAdmin ? 'ADMIN' : 'USER',
        department: isInitialAdmin ? 'ศูนย์เทคโนโลยีสารสนเทศ' : 'ทั่วไป',
        memberCode: isInitialAdmin ? 'ADM-001' : '',
        avatarUrl: params.picture || '',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          updatedAt: new Date(),
        },
      })
      .returning();
    userRow = inserted;
  }

  const techRows = await db
    .select()
    .from(technicians)
    .where(eq(technicians.userId, userRow.id))
    .limit(1);

  const { passwordHash: _ph, ...safe } = userRow;
  return {
    ...safe,
    technicianProfile: techRows[0] || null,
  };
}

async function resolveUserFromToken(token: string): Promise<SafeUser | null> {
  // 1. Check custom signed session token
  if (token.startsWith('itc.')) {
    const payload = verifySessionToken(token);
    if (!payload) return null;
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.uid, payload.uid))
      .limit(1);
    if (rows.length === 0) return null;
    const userRow = rows[0];
    const techRows = await db
      .select()
      .from(technicians)
      .where(eq(technicians.userId, userRow.id))
      .limit(1);
    const { passwordHash: _ph, ...safe } = userRow;
    return {
      ...safe,
      technicianProfile: techRows[0] || null,
    };
  }

  // 2. Verify Firebase ID token
  const decoded = await adminAuth.verifyIdToken(token);
  const email = decoded.email || `${decoded.uid}@firebase.local`;
  return await getOrCreateGoogleUser({
    uid: decoded.uid,
    email,
    name: decoded.name,
    picture: decoded.picture,
  });
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนดำเนินการ' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'โทเค็นยืนยันตัวตนไม่ถูกต้อง' });
  }

  try {
    const user = await resolveUserFromToken(token);
    if (!user) {
      return res.status(401).json({ error: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
    }
    if (!user.isActive) {
      return res.status(403).json({ error: 'บัญชีผู้ใช้งานนี้ถูกระงับการใช้งาน' });
    }
    req.dbUser = user;
    req.authUid = user.uid;
    next();
  } catch (error) {
    console.error('Authentication verification failed:', error);
    return res.status(401).json({ error: 'ไม่สามารถยืนยันตัวตนได้ กรุณาเข้าสู่ระบบใหม่' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      try {
        const user = await resolveUserFromToken(token);
        if (user && user.isActive) {
          req.dbUser = user;
          req.authUid = user.uid;
        }
      } catch {
        // Ignore invalid optional auth token
      }
    }
  }
  next();
};

export const requireRole = (...allowedRoles: Array<'USER' | 'TECHNICIAN' | 'ADMIN'>) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบ' });
    }
    if (!allowedRoles.includes(req.dbUser.role as 'USER' | 'TECHNICIAN' | 'ADMIN')) {
      return res.status(403).json({ error: 'คุณไม่มีสิทธิ์เข้าถึงส่วนนี้' });
    }
    next();
  };
};
