import { describe, expect, it } from 'vitest';
import { getSupplierItemImages } from './supplier-item-images';

describe('supplier item images', () => {
  const product = {
    variants: [{ id: 'red', mainImage: 'local://red.jpg' }, { id: 'blue', mainImage: null }],
    images: [
      { url: 'general.jpg', variantId: null, isMain: true },
      { url: 'red-detail.jpg', variantId: 'red', isMain: false },
      { url: 'blue.jpg', variantId: 'blue', isMain: false },
    ],
  };
  it('returns only the ordered variant images, starting with its main image', () => {
    expect(getSupplierItemImages(product, 'red')).toEqual(['/red.jpg', 'red-detail.jpg']);
    expect(getSupplierItemImages(product, 'blue')).toEqual(['blue.jpg']);
  });
  it('falls back to general images without showing another variant', () => {
    expect(getSupplierItemImages(product, 'missing')).toEqual(['general.jpg']);
    expect(getSupplierItemImages({ ...product, images: product.images.slice(1) }, 'missing')).toEqual([]);
    expect(getSupplierItemImages(null, 'red')).toEqual([]);
  });
});
