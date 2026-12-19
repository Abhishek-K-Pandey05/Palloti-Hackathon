import jwt from 'jsonwebtoken';
import { getDb } from '../data/store.js';

export const JWT_SECRET = process.env.JWT_SECRET || 'ev-fleet-optimizer-dev-secret-key-2026';

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      companyId: user.companyId,
      driverId: user.driverId || null,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, _id, __v, ...rest } = user;
  return rest;
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = getDb().users.find((u) => u.id === payload.sub);
    if (!user) {
      return res.status(401).json({ error: 'User session no longer valid' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission for this action' });
    }
    next();
  };
}
