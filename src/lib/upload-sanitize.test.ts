import { describe, expect, it } from 'vitest';
import { ALLOWED_UPLOAD_BUCKETS, isValidBucketName, sanitizeUploadFolder } from './upload-sanitize';

describe('isValidBucketName', () => {
  it.each(['uploads', 'product-images', 'brand-assets', 'abc'])('accepts %s', (name) => {
    expect(isValidBucketName(name)).toBe(true);
  });
  it.each(['', 'ab', '../etc', 'UPPER', 'a/b', '-leading', 'with space', 'a'.repeat(64)])('rejects %j', (name) => {
    expect(isValidBucketName(name)).toBe(false);
  });
  it('allow-list only contains valid bucket names', () => {
    for (const bucket of ALLOWED_UPLOAD_BUCKETS) expect(isValidBucketName(bucket)).toBe(true);
  });
});

describe('sanitizeUploadFolder', () => {
  it('returns undefined for empty input', () => {
    expect(sanitizeUploadFolder('')).toBeUndefined();
    expect(sanitizeUploadFolder(undefined)).toBeUndefined();
    expect(sanitizeUploadFolder('///')).toBeUndefined();
  });
  it('removes path traversal segments', () => {
    expect(sanitizeUploadFolder('../../etc')).toBe('etc');
    expect(sanitizeUploadFolder('a/./b/../c')).toBe('a/b/c');
    expect(sanitizeUploadFolder(String.raw`..\..\secret`)).toBe('secret');
  });
  it('keeps normal folders, including Arabic names', () => {
    expect(sanitizeUploadFolder('categories')).toBe('categories');
    expect(sanitizeUploadFolder('/products/2026/')).toBe('products/2026');
    expect(sanitizeUploadFolder('عطور')).toBe('عطور');
  });
  it('replaces unsafe characters', () => {
    expect(sanitizeUploadFolder('a b?c*')).toBe('a_b_c_');
  });
});
