import { describe, expect, it } from 'vitest';
import { categoryKind, formatProductCount, subtreeIds } from './category-cards';

describe('formatProductCount', () => {
  it('uses the Arabic plural forms', () => {
    expect(formatProductCount(0, true)).toBe('0 منتج');
    expect(formatProductCount(1, true)).toBe('منتج واحد');
    expect(formatProductCount(2, true)).toBe('منتجين');
    expect(formatProductCount(3, true)).toBe('3 منتجات');
    expect(formatProductCount(10, true)).toBe('10 منتجات');
    expect(formatProductCount(11, true)).toBe('11 منتج');
  });

  it('handles English', () => {
    expect(formatProductCount(1, false)).toBe('1 product');
    expect(formatProductCount(4, false)).toBe('4 products');
  });
});

describe('subtreeIds', () => {
  it('collects the category and all its descendants', () => {
    const nodes = [
      { id: 'a', parentId: null },
      { id: 'b', parentId: 'a' },
      { id: 'c', parentId: 'b' },
      { id: 'x', parentId: null },
    ];
    expect([...subtreeIds('a', nodes)].sort()).toEqual(['a', 'b', 'c']);
  });
});

describe('categoryKind', () => {
  it('recognises the store categories by their Arabic name', () => {
    expect(categoryKind('', 'المكياج')).toBe('makeup');
    expect(categoryKind('', 'العطور والبخور')).toBe('perfume');
    expect(categoryKind('', 'العناية بالبشرة')).toBe('skin');
    expect(categoryKind('', 'العناية بالجسم')).toBe('body');
    expect(categoryKind('', 'العناية بالشعر')).toBe('hair');
    expect(categoryKind('', 'الهدايا والبكجات')).toBe('gift');
    expect(categoryKind('', 'قسم جديد')).toBe('other');
  });
});
