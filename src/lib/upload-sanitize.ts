// Pure helpers (no server-only dependency) so they can be unit-tested directly.

/** Storage buckets that upload endpoints may write to. */
export const ALLOWED_UPLOAD_BUCKETS = ['product-images', 'uploads'] as const;

const BUCKET_NAME_PATTERN = /^[a-z0-9][a-z0-9-]{2,62}$/;

/** True when `name` is a syntactically valid bucket name. */
export function isValidBucketName(name: string): boolean {
  return BUCKET_NAME_PATTERN.test(name);
}

/** Strip path traversal and unsafe characters from an upload folder. */
export function sanitizeUploadFolder(folder: string | null | undefined): string | undefined {
  if (!folder) return undefined;
  const cleaned = folder
    .split(/[\\/]+/)
    .map((part) => part.trim())
    .filter((part) => part && part !== '.' && part !== '..')
    .map((part) => part.replace(/[^\p{L}\p{N}_.-]/gu, '_'))
    .join('/');
  return cleaned || undefined;
}
