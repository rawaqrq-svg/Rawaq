export type CategoryKind = 'makeup' | 'perfume' | 'skin' | 'body' | 'hair' | 'gift' | 'other';

const KIND_PATTERNS: [CategoryKind, RegExp][] = [
  ['gift', /gift|هدايا|بكج/i],
  ['perfume', /perfume|fragrance|عطور|بخور/i],
  ['makeup', /makeup|مكياج|ميكب/i],
  ['hair', /hair|شعر/i],
  ['body', /body|جسم/i],
  ['skin', /skin|بشرة/i],
];

export function categoryKind(slug: string, name: string): CategoryKind {
  const text = `${slug} ${name}`;
  return KIND_PATTERNS.find(([, pattern]) => pattern.test(text))?.[0] ?? 'other';
}

export function formatProductCount(count: number, isAr: boolean): string {
  if (!isAr) return `${count} ${count === 1 ? 'product' : 'products'}`;
  if (count === 1) return 'منتج واحد';
  if (count === 2) return 'منتجين';
  if (count >= 3 && count <= 10) return `${count} منتجات`;
  return `${count} منتج`;
}

/** The id itself plus every descendant, so a parent card counts its subcategories' products. */
export function subtreeIds(rootId: string, nodes: { id: string; parentId: string | null }[]): Set<string> {
  const ids = new Set([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const node of nodes) {
      if (node.parentId && ids.has(node.parentId) && !ids.has(node.id)) {
        ids.add(node.id);
        grew = true;
      }
    }
  }
  return ids;
}
