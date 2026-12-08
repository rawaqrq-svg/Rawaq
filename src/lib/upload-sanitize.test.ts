import { describe, expect, it } from 'vitest';
import { ALLOWED_UPLOAD_BUCKETS, isValidBucketName, sanitizeUploadFolder, toStorageBaseName } from './upload-sanitize';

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
  it('keeps normal ASCII folders', () => {
    expect(sanitizeUploadFolder('categories')).toBe('categories');
    expect(sanitizeUploadFolder('/products/2026/')).toBe('products/2026');
    // Supabase Storage rejects non-ASCII keys, so an Arabic-only folder is dropped.
    expect(sanitizeUploadFolder('عطور')).toBeUndefined();
    expect(sanitizeUploadFolder('products/عطور')).toBe('products');
  });
  it('replaces unsafe characters', () => {
    expect(sanitizeUploadFolder('a b?c*')).toBe('a_b_c_');
  });
});

describe('toStorageBaseName', () => {
  it('produces only characters Supabase Storage accepts', () => {
    expect(toStorageBaseName('رواق__أناقة_الافتتاح_التجريبي')).toBe('');
    expect(toStorageBaseName('عطر Oud 50ml (جديد)')).toBe('Oud_50ml');
    expect(toStorageBaseName('summer-sale_2026')).toBe('summer-sale_2026');
    expect(toStorageBaseName('a'.repeat(60))).toHaveLength(40);
  });
});

