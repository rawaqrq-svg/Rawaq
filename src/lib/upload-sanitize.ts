// Pure helpers (no server-only dependency) so they can be unit-tested directly.

/** Storage buckets that upload endpoints may write to. */
export const ALLOWED_UPLOAD_BUCKETS = ['product-images', 'uploads'] as const;

const BUCKET_NAME_PATTERN = /^[a-z0-9][a-z0-9-]{2,62}$/;

/** True when `name` is a syntactically valid bucket name. */
export function isValidBucketName(name: string): boolean {
  return BUCKET_NAME_PATTERN.test(name);
}

/**
 * Readable part of a storage file name. Supabase Storage rejects non-ASCII keys
 * ("Invalid key"), so Arabic and other characters are dropped; may return ''.
 */
export function toStorageBaseName(name: string): string {
  return name
    .replace(/[^A-Za-z0-9_-]+/g, '_')
    .slice(0, 40)
    .replace(/^[_-]+|[_-]+$/g, '');
}

/** Strip path traversal and unsafe characters from an upload folder. */
export function sanitizeUploadFolder(folder: string | null | undefined): string | undefined {
  if (!folder) return undefined;
  const cleaned = folder
    .split(/[\\/]+/)
    .map((part) => part.trim())
    .filter((part) => part && part !== '.' && part !== '..')
    .map((part) => part.replace(/[^A-Za-z0-9_.-]/g, '_'))
    .filter((part) => /[A-Za-z0-9]/.test(part))
    .join('/');
  return cleaned || undefined;
}
