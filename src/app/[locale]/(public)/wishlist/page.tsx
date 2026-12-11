import WishlistClient from './WishlistClient';

export default async function WishlistPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const isAr = locale === 'ar';

  return (
    <div className="min-h-screen bg-linen pb-24">
      {/* Header */}
      <section className="bg-brand py-16 sm:py-24 relative overflow-hidden border-b border-accent/60 text-center text-white">
        <p className="rawaq-eyebrow text-linen">YOUR FAVORITES</p>
        <h1 className="mt-4 text-4xl md:text-5xl !text-white">{isAr ? 'قائمة الأمنيات' : 'My Wishlist'}</h1>
      </section>

      <div className="mx-auto max-w-5xl px-5 sm:px-8 -mt-8 relative z-10">
        <WishlistClient locale={locale} />
      </div>
    </div>
  );
}
