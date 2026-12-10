type ItemImage = { url: string; variantId: string | null; isMain: boolean };
type ItemProduct = {
  images: ItemImage[];
  variants: { id: string; mainImage: string | null }[];
};

export function getSupplierItemImages(product: ItemProduct | null | undefined, variantId: string | null | undefined): string[] {
  if (!product) return [];
  const variant = product.variants.find((item) => item.id === variantId);
  const specific = product.images.filter((image) => variantId && image.variantId === variantId);
  const selected = variant?.mainImage || specific.length
    ? [variant?.mainImage, ...specific.map((image) => image.url)]
    : [...product.images.filter((image) => image.variantId === null && image.isMain),
       ...product.images.filter((image) => image.variantId === null && !image.isMain)].map((image) => image.url);
  return [...new Set(selected.filter((url): url is string => Boolean(url)).map((url) => url.replace(/^local:\/\//, '/')))];
}
