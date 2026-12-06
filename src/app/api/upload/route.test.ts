import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  upload: vi.fn(),
  findProduct: vi.fn(),
  createImage: vi.fn(),
}));

vi.mock('@/lib/upload-permission', async () => {
  const sanitize = await vi.importActual<typeof import('@/lib/upload-sanitize')>('@/lib/upload-sanitize');
  return { ...sanitize, authorizeUpload: mocks.authorize };
});
vi.mock('@/lib/storage/image-service', () => ({ uploadAndOptimizeFile: mocks.upload }));
vi.mock('@/lib/db', () => ({
  prisma: {
    product: { findUnique: mocks.findProduct },
    productImage: { create: mocks.createImage },
  },
}));

import { POST } from './route';

function request(fields: Record<string, string | Blob> = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === 'string') form.set(key, value);
    else form.set(key, value, 'photo.png');
  }
  return new Request('http://localhost/api/upload', { method: 'POST', body: form });
}

const image = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' });

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  mocks.upload.mockResolvedValue({ success: true, url: 'https://cdn.example/a.webp', fileName: 'a.webp' });
});

describe('POST /api/upload', () => {
  it('rejects anonymous callers before touching storage', async () => {
    mocks.authorize.mockResolvedValue({ ok: false, status: 401 });
    const res = await POST(request({ image }));
    expect(res.status).toBe(401);
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it('rejects employees without upload permission', async () => {
    mocks.authorize.mockResolvedValue({ ok: false, status: 403 });
    const res = await POST(request({ image }));
    expect(res.status).toBe(403);
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it('rejects buckets outside the allow-list', async () => {
    mocks.authorize.mockResolvedValue({ ok: true, session: {} });
    const res = await POST(request({ image, bucket: 'evil-bucket' }));
    expect(res.status).toBe(400);
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it('requires manage:products to attach an image to a product', async () => {
    mocks.authorize
      .mockResolvedValueOnce({ ok: true, session: {} })
      .mockResolvedValueOnce({ ok: false, status: 403 });
    const res = await POST(request({ image, productId: 'p1' }));
    expect(res.status).toBe(403);
    expect(mocks.authorize).toHaveBeenLastCalledWith('manage:products');
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it('uploads for an authorized employee and sanitizes the folder', async () => {
    mocks.authorize.mockResolvedValue({ ok: true, session: {} });
    const res = await POST(request({ image, folder: '../../x' }));
    expect(res.status).toBe(200);
    expect(mocks.upload).toHaveBeenCalledWith(expect.objectContaining({ bucket: 'product-images', folder: 'x' }));
    expect((await res.json()).success).toBe(true);
  });

  it('returns 400 when no file is sent', async () => {
    mocks.authorize.mockResolvedValue({ ok: true, session: {} });
    expect((await POST(request({}))).status).toBe(400);
  });
});
