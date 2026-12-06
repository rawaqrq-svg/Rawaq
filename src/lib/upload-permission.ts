import 'server-only';
import { getCurrentSession } from './auth';
import { getEmployeePermissions, requireAuth } from './dal';
import { isMainAdminRole } from './admin-permissions';

export { ALLOWED_UPLOAD_BUCKETS, isValidBucketName, sanitizeUploadFolder } from './upload-sanitize';

/** Permissions that allow an employee to upload media. */
export const UPLOAD_PERMISSIONS = [
  'manage:settings',
  'manage:products',
  'manage:categories',
  'manage:brands',
  'manage:cms',
] as const;

export type UploadSession = NonNullable<Awaited<ReturnType<typeof getCurrentSession>>>;

/**
 * Non-throwing, non-redirecting upload authorization for route handlers.
 * Returns the session when the employee may upload, otherwise a status code.
 */
export async function authorizeUpload(
  requiredAction?: string,
): Promise<{ ok: true; session: UploadSession } | { ok: false; status: 401 | 403 }> {
  const session = await getCurrentSession();
  if (!session) return { ok: false, status: 401 };

  if (isMainAdminRole(session.employee.role.name)) return { ok: true, session };

  const granted = await getEmployeePermissions(session.employeeId);
  const allowed = requiredAction
    ? granted.includes(requiredAction)
    : UPLOAD_PERMISSIONS.some((permission) => granted.includes(permission));
  return allowed ? { ok: true, session } : { ok: false, status: 403 };
}

/** Server-action variant: redirects unauthenticated users and throws when forbidden. */
export async function requireUploadPermission() {
  const session = await requireAuth();
  const result = await authorizeUpload();
  if (!result.ok) {
    throw new Error(
      `Unauthorized Access: ${session.employee.role.name} does not have upload permission`,
    );
  }
  return session;
}
