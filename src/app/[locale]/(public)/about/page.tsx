import Link from 'next/link';
import type { Metadata } from 'next';
import { TatreezDiamond, TatreezEmbroideryIcon } from '@/components/RawaqMotifs';
import { BuqjaLogo } from '@/components/BuqjaLogo';

export const metadata: Metadata = {
  title: 'قصتنا',
  description: 'قصة بُقجة: متجر بيجمعلك كل زينتك بصُرّة وحدة، من الميكب والعطور ومستلزمات العناية.',
};

export const revalidate = 86400;

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const isAr = locale !== 'en';

  return (
    <main dir={isAr ? 'rtl' : 'ltr'} className="overflow-x-hidden">

      {/* ═══════════════════════════════════════════════════
          المشهد 01 — الاستهلال: الصورة الافتتاحية والنافذة المعمارية
      ═══════════════════════════════════════════════════ */}
      <section className="relative min-h-[75vh] sm:min-h-[85vh] flex items-center justify-center overflow-hidden bg-ink">
        {/* الخلفية الزيتونية التراثية العميقة */}
        <div
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse at 50% 30%, #8A1C2B 0%, #6E1622 50%, #2B1D17 100%)',
          }}
        />

        {/* زخارف أغصان الزيتون الطبيعية في الأركان */}
        <TatreezDiamond className="absolute -start-24 -top-24 w-96 text-white opacity-[0.08] pointer-events-none rotate-45" />
        <TatreezDiamond className="absolute -end-24 -bottom-24 w-96 text-white opacity-[0.08] pointer-events-none -rotate-135" />

        {/* قوس معماري رمزي في الخلفية */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[85vw] max-w-[680px] h-[70vh] rounded-t-[22rem] border border-accent/20 opacity-40" />
        </div>

        {/* المحتوى التحريري الرئيسي */}
        <div className="relative z-10 mx-auto w-full max-w-4xl px-5 sm:px-8 py-20 text-center">
          <span className="inline-flex items-center gap-2 mb-5 px-4 py-1.5 rounded-full border border-accent/40 bg-accent/15 text-linen text-xs font-bold tracking-[0.25em] uppercase shadow-sm">
            ✦ {isAr ? 'قصة بُقجة' : 'THE STORY OF BUQJA'} ✦
          </span>
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold text-white leading-[1.25] mb-6 font-heading">
            {isAr ? 'بُقجة...' : 'Buqja...'}
            <br />
            <span className="text-linen">
              {isAr ? 'كل زينتك بصُرّة وحدة' : 'All your beauty in one bundle'}
            </span>
          </h1>
          <p className="text-base sm:text-xl text-white/85 max-w-2xl mx-auto leading-relaxed font-light">
            {isAr
              ? 'من بقجة أمك لبقجتك: كل إشي غالي، مجموع ومرتب بمطرح واحد.'
              : 'From your mother\'s bundle to yours: everything precious, gathered in one place.'}
          </p>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          المشهد 02 — لماذا بُقجة؟ (الفلسفة والبداية)
      ═══════════════════════════════════════════════════ */}
      <section className="bg-linen py-20 sm:py-28 relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 text-center">
          <span className="rawaq-eyebrow text-brand">{isAr ? 'الحكاية' : 'THE STORY'}</span>
          <h2 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-bold text-ink leading-[1.35] font-heading">
            {isAr ? 'ليش بُقجة؟' : 'Why Buqja?'}
          </h2>
          <div className="mx-auto my-7 h-px w-14 bg-accent" />

          <div className="space-y-6 text-ink text-base sm:text-lg leading-relaxed max-w-2xl mx-auto">
            <p className="font-medium text-lg sm:text-xl text-ink">
              {isAr
                ? 'زمان، كانت الأم الأردنية تجمع جهاز بنتها ببقجة قماش مطرزة بإيدها، فيها الأواعي والعطر والكحل وكل إشي غالي.'
                : 'Jordanian mothers used to gather their daughter\'s trousseau in a cloth bundle they embroidered by hand: her clothes, perfume, kohl and everything precious.'}
            </p>
            <p className="text-ink-muted">
              {isAr
                ? 'بُقجة بترجّع هالفكرة: متجر بيجمعلك كل زينتك بصُرّة وحدة، من الميكب والعطور ومستلزمات العناية. بنختارلك المنتجات بذوق بنت البلد، وبنلفّ كل طلبية ببقجة كأنها هدية من الأهل.'
                : 'Buqja brings that idea back: one store that gathers all your beauty in one bundle — makeup, perfume and care. We choose each product with a local eye and wrap every order like a gift from home.'}
            </p>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          المشهد 03 — من أرضنا نستمد الإلهام (المعمار والتطريز)
      ═══════════════════════════════════════════════════ */}
      <section className="bg-white py-20 sm:py-28 border-y border-line">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid md:grid-cols-2 gap-12 lg:gap-20 items-center">
            {/* Text Side */}
            <div className={isAr ? 'order-1' : 'order-2'}>
              <span className="rawaq-eyebrow text-brand">{isAr ? 'جذورنا' : 'OUR ROOTS'}</span>
              <h2 className="mt-4 text-3xl sm:text-4xl font-bold text-ink leading-[1.35] font-heading">
                {isAr ? 'غرزة من تراثنا' : 'A stitch from our heritage'}
              </h2>
              <div className="my-6 h-px w-12 bg-accent" />
              <div className="space-y-5 text-ink-muted leading-relaxed text-base sm:text-lg">
                <p>
                  {isAr
                    ? 'التطريز الأردني مش بس زينة. كل غرزة فيه قعدة حلوة، وصبر أم، وحكاية بتنتقل من جيل لجيل. ومن هون أخذت بُقجة شكلها.'
                    : 'Jordanian tatreez is more than decoration. Every stitch holds a mother\'s patience and a story passed down. That is where Buqja gets its shape.'}
                </p>
                <p className="text-sm sm:text-base text-ink-muted">
                  {isAr
                    ? 'وعشان هيك بنهتم بالتفاصيل: منتج أصلي، سعر واضح، ولفّة بتفرّح القلب.'
                    : 'So we care about the details: authentic products, clear prices and wrapping that makes you smile.'}
                </p>
              </div>
            </div>

            {/* Visual Side — Heritage Architectural & Embroidery Composition */}
            <div className={`grid grid-cols-2 gap-4 ${isAr ? 'order-2' : 'order-1'}`}>
              {/* بطاقة معمار الحجر وأقواسه التاريخية */}
              <div className="flex flex-col items-center justify-center p-7 sm:p-8 rounded-t-[4rem] rounded-b-2xl bg-brand text-white shadow-lg text-center group hover:bg-brand-hover transition-all duration-300">
                <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mb-4 p-2.5 border border-line/30 shadow-inner group-hover:scale-105 transition-transform duration-300">
                  <TatreezDiamond className="w-full h-full" />
                </div>
                <h3 className="font-heading font-bold text-lg mb-1 text-linen">
                  {isAr ? 'قماشة البقجة' : 'The Bundle'}
                </h3>
                <p className="text-xs text-white/80 leading-relaxed max-w-[180px]">
                  {isAr ? 'بتلمّ كل إشي غالي عليكي' : 'Holds everything dear to you'}
                </p>
              </div>

              {/* بطاقة خيوط التطريز التراثية */}
              <div className="flex flex-col items-center justify-center p-7 sm:p-8 mt-6 rounded-b-[4rem] rounded-t-2xl bg-linen border border-line text-ink shadow-md text-center group hover:border-accent hover:shadow-lg transition-all duration-300">
                <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center mb-4 p-2 border border-accent/30 shadow-xs group-hover:scale-105 transition-transform duration-300">
                  <TatreezEmbroideryIcon className="w-full h-full" />
                </div>
                <h3 className="font-heading font-bold text-lg mb-1 text-ink">
                  {isAr ? 'خيوط التطريز' : 'Living Embroidery'}
                </h3>
                <p className="text-xs text-ink-muted leading-relaxed max-w-[180px]">
                  {isAr ? 'غرزة بإيد وحكاية بقلب' : 'Craftsmanship and cultural memory'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* فاصل تطريز تراثي فخم يربط المشاهد */}
      <div className="w-full py-3.5 bg-linen/70 border-b border-line/80">
        <div className="max-w-4xl mx-auto px-4 flex items-center justify-center gap-4 text-xs font-semibold text-ink/85">
          <span className="hidden sm:inline-block h-px w-24 bg-accent/40" />
          <span className="flex items-center gap-2">
            <span className="text-brand font-bold">✦</span>
            <span>{isAr ? 'كل غرزة إلها حكاية' : 'Every stitch tells a story'}</span>
            <span className="text-brand font-bold">✦</span>
          </span>
          <span className="hidden sm:inline-block h-px w-24 bg-accent/40" />
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════
          المشهد 04 — في شعارنا حكاية (الشعار الرسمي وعناصره)
      ═══════════════════════════════════════════════════ */}
      <section className="bg-bg py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid md:grid-cols-[auto_1fr] gap-12 lg:gap-20 items-center">
            {/* Logo Visual Presentation */}
            <div className="flex items-center justify-center">
              <div className="relative flex items-center justify-center w-56 h-56 sm:w-68 sm:h-68 rounded-full bg-brand shadow-2xl p-6">
                <div className="absolute inset-3 rounded-full border border-accent/30" />
                <BuqjaLogo variant="onBrand" layout="stacked" size="lg" showLatin className="relative" />
              </div>
            </div>

            {/* Elements Description */}
            <div>
              <span className="rawaq-eyebrow text-brand">{isAr ? 'شو بيهمنا' : 'OUR VALUES'}</span>
              <h2 className="mt-4 text-3xl sm:text-4xl font-bold text-ink leading-[1.35] font-heading">
                {isAr ? 'أصالة · دفا · ثقة' : 'Authentic · Warm · Trusted'}
              </h2>
              <div className="my-6 h-px w-12 bg-accent" />
              <p className="text-ink-muted leading-relaxed mb-8 text-base sm:text-lg">
                {isAr
                  ? 'شعارنا صُرّة معقودة وعليها غرزة تطريز، وفيها ثلاث أشياء ما بنتنازل عنها:'
                  : 'Our mark is a tied bundle with a cross-stitch, standing for three things we hold to:'}
              </p>

              <div className="grid sm:grid-cols-3 gap-5">
                {[
                  {
                    icon: <TatreezDiamond className="w-9 h-9" />,
                    title: isAr ? 'أصالة' : 'Authentic',
                    desc: isAr ? 'منتجات مختارة بذوق بنت البلد.' : 'Products chosen with a local eye.',
                  },
                  {
                    icon: <TatreezDiamond className="w-9 h-9" />,
                    title: isAr ? 'دفا' : 'Warm',
                    desc: isAr ? 'كل طلب بيوصل ملفوف كأنه هدية من الأهل.' : 'Every order arrives wrapped like a gift from home.',
                  },
                  {
                    icon: <TatreezDiamond className="w-9 h-9" />,
                    title: isAr ? 'ثقة' : 'Trusted',
                    desc: isAr ? 'منتجات أصلية وأسعار واضحة وتوصيل بموعده.' : 'Authentic products, clear prices, on-time delivery.',
                  },
                ].map(({ icon, title, desc }) => (
                  <div
                    key={title}
                    className="flex flex-col gap-3 p-6 rounded-2xl bg-white border border-line shadow-sm hover:border-accent hover:shadow-md transition-all duration-300 group"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-linen flex items-center justify-center p-2.5 border border-line group-hover:bg-white group-hover:border-accent/60 transition-colors duration-300">
                      {icon}
                    </div>
                    <h3 className="font-heading font-bold text-ink text-lg mt-1">{title}</h3>
                    <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          المشهد 05 — عالم يشبه تفاصيلكِ (الثلاثية الجمالية)
      ═══════════════════════════════════════════════════ */}
      <section className="bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 text-center">
          <span className="rawaq-eyebrow text-brand">{isAr ? 'عالمنا' : 'OUR OFFERING'}</span>
          <h2 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-bold text-ink leading-[1.35] font-heading">
            {isAr ? 'شو بتلاقي بالبقجة' : 'What is in the bundle'}
          </h2>
          <div className="mx-auto my-7 h-px w-14 bg-accent" />
          <div className="space-y-5 text-ink-muted leading-relaxed max-w-2xl mx-auto text-base sm:text-lg">
            <p>
              {isAr
                ? 'عطر بيضل معك طول اليوم، وميكب بيبيّن حلاكي، وعناية بتدلّل بشرتك وشعرك.'
                : 'Perfume that stays with you all day, makeup that shows your glow, and care for your skin and hair.'}
            </p>
          </div>

          {/* تبويبات سريعة للتصنيفات بحواف ناعمة */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
            <Link href={`/${locale}/shop`} className="btn-rawaq-filter active">
              {isAr ? 'شوفي كل التشكيلة' : 'Explore All Collections'}
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          المشهد 06 — الخاتمة والدعوة (لكل يوم تفاصيله... ولكِ بُقجةكِ)
      ═══════════════════════════════════════════════════ */}
      <section className="bg-brand py-20 sm:py-28 relative overflow-hidden text-white">
        <TatreezDiamond className="absolute -end-20 -bottom-20 w-80 text-white opacity-[0.06] pointer-events-none" />
        <TatreezDiamond className="absolute -start-20 -top-20 w-80 text-white opacity-[0.06] pointer-events-none rotate-180" />

        <div className="relative z-10 mx-auto max-w-3xl px-5 sm:px-8 text-center">
          <span className="inline-block mb-4 text-linen text-xs font-bold tracking-[0.25em] uppercase">
            BUQJA
          </span>
          <h2 className="text-3xl sm:text-5xl font-bold text-white leading-[1.35] mb-6 font-heading">
            {isAr ? 'جهّزي حالك...' : 'Get ready...'}
            <br />
            <span className="text-linen">
              {isAr ? 'وبقجتك علينا' : 'we will wrap the bundle'}
            </span>
          </h2>
          <p className="text-base sm:text-lg text-white/80 max-w-xl mx-auto leading-relaxed mb-10">
            {isAr
              ? 'نقّي اللي بيعجبك، والباقي علينا لحد باب بيتك.'
              : 'Pick what you love and we will bring it to your door.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link href={`/${locale}/shop`} className="btn-rawaq-primary bg-white !text-ink hover:bg-linen shadow-xl">
              {isAr ? 'عبّي بقجتك' : 'Start your bundle'}
            </Link>
            <Link href={`/${locale}/contact`} className="btn-rawaq-ghost btn-rawaq-ghost--on-dark">
              {isAr ? 'تواصلي معنا' : 'Contact us'}
            </Link>
          </div>
        </div>
      </section>

    </main>
  );
}
