import { anonClient, userClient } from '../config/supabase.js';
import { HttpError, asyncHandler } from '../shared/httpError.js';
import { throwIfError } from '../shared/dbError.js';
import { env } from '../config/env.js';
import { log } from '../shared/logger.js';
import { isVerifiedUniversityUser } from '../modules/identity/validators.js';

// Single enforcement point for authentication (supports the Security quality attribute).


export function createRequireAuth(
  getUser = (token) => anonClient.auth.getUser(token),
  domain = env.universityEmailDomain
) {
  return asyncHandler(async (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ')
      ? header.slice(7)
      : null;

    if (!token) {
      log('warn', 'auth_failed', { reason: 'missing_token', path: req.path });
      throw new HttpError(401, 'Authentication required');
    }

    const { data, error } = await getUser(token);

    if (error || !data?.user) {
      log('warn', 'auth_failed', { reason: 'invalid_token', path: req.path });
      throw new HttpError(401, 'Invalid or expired token');
    }

    if (!isVerifiedUniversityUser(data.user, domain)) {
      log('warn', 'auth_failed', { reason: 'not_verified_university_user', userId: data.user.id, path: req.path });
      throw new HttpError(403, 'Verified university email required');
    }

    req.user = {
      id: data.user.id,
      email: data.user.email
    };

    req.token = token;
    next();
  });
}

export const requireAuth = createRequireAuth();


export const requireAdmin = asyncHandler(async (req, res, next) => {
  const { data, error } = await userClient(req.token)
    .from('profiles').select('role').eq('id', req.user.id).single();
  throwIfError(error);
  if (data.role !== 'admin') {
    log('warn', 'admin_access_denied', { userId: req.user.id, path: req.path });
    throw new HttpError(403, 'Admin only');
  }
  next();
});
