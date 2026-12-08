import { describe, expect, it, vi } from 'vitest';

const { upload } = vi.hoisted(() => ({ upload: vi.fn(async (_key: string) => ({ error: null })) }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    storage: {
      listBuckets: async () => ({ data: [{ name: 'uploads', public: true }], error: null }),
      getBucket: async () => ({ data: { name: 'uploads', public: true }, error: null }),
      createBucket: async () => ({ error: null }),
      updateBucket: async () => ({ error: null }),
      from: () => ({ upload, getPublicUrl: (key: string) => ({ data: { publicUrl: `https://cdn.test/${key}` } }) }),
    },
  }),
}));

import { uploadAndOptimizeFile } from './image-service';

// The character set Supabase Storage accepts in an object key.
const SUPABASE_KEY = /^[A-Za-z0-9_/!\-.*'() &$@=;:+,?]+$/;

describe('uploadAndOptimizeFile', () => {
  it('builds a valid storage key from an Arabic file name', async () => {
    // The client is mocked above; these only get past the "not configured" guard.
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://storage.test');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-only');
    const result = await uploadAndOptimizeFile({
      file: Buffer.from('not-an-image'),
      filename: 'رواق__أناقة_الافتتاح_التجريبي.webp',
      bucket: 'uploads',
      forceWebp: false,
    });
    expect(result.error).toBeUndefined();
    expect(upload.mock.calls[0][0]).toMatch(SUPABASE_KEY);
    expect(upload.mock.calls[0][0]).toMatch(/^\d+-[a-z0-9]+\.webp$/);
  });
});
