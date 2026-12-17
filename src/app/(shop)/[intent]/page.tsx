/**
 * SERVICE-INTENT PAGES — /ro-installation-patna, /ro-amc-patna, …
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * WHY A ROOT-LEVEL DYNAMIC SEGMENT
 * ────────────────────────────────
 * These six URLs are single-segment and keyword-first by design:
 *
 *     /ro-installation-patna          not  /service/installation
 *     /ro-membrane-replacement-patna  not  /service/membrane
 *
 * That is the shape competitors rank with, and unlike the area pages there is
 * no variable part inside the segment — each slug is a complete literal
 * string. So a single [intent] segment expresses all six cleanly, which the
 * abandoned `/ro-service-[area]-patna` attempt could not do.
 *
 * THE SHADOWING RISK, AND HOW IT IS CONTAINED
 * ───────────────────────────────────────────
 * A root-level dynamic segment sits at the same level as /products, /cart,
 * /blog and every other page. Next.js resolves static segments before dynamic
 * ones, so real routes always win — but anything NOT matching a real route
 * would fall in here and could return 200 for a URL that should be a 404.
 *
 * Three guards, in order:
 *   1. generateStaticParams returns exactly the six known slugs.
 *   2. dynamicParams = false — Next refuses to render any param outside that
 *      list and returns a real 404. This is the hard stop.
 *   3. getIntent() + notFound() as a belt-and-braces runtime check.
 *
 * The verification script asserts /some-random-url still 404s, and that every
 * existing top-level route still resolves to its own page rather than to this
 * one. That test exists because this exact class of route is how a catch-all
 * silently eats a site.
 *
 * WHAT THESE PAGES ARE FOR
 * ────────────────────────
 * Measured 8 Sep 2026: rocareindia.com ships separate sitemaps for
 * installation (165 URLs), AMC (165) and repair, totalling 2,369 service-type
 * URLs. We had 55 place pages and 21 brand pages and nothing for the job
 * itself. "ro installation charges in patna" had no page to land on.
 */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  SERVICE_INTENTS, getIntent, intentDuration,
} from '@/lib/seo/service-intent-data';
import { SERVICE_AREAS, SERVICED_BRANDS } from '@/lib/seo/patna-service-data';
import {
  localBusinessSchema, faqSchema, breadcrumbSchema, howToSchema, jsonLd,
  organizationSchema, websiteSchema,
} from '@/lib/seo/schema';
import FaqAccordion from '@/components/home/FaqAccordion';
import QuickBookForm from '@/components/home/QuickBookForm';
import TrustBadges from '@/components/ui/TrustBadges';
import AreaWorkProof, { serviceShots, imageObjectSchema } from '@/components/home/AreaWorkProof';
import { BRAND, CONTACT, SERVICE } from '@/lib/constants';
import { areaPath } from '@/lib/seo/area-url';
import { applyRatesToRows } from '@/lib/seo/rate-overrides';
import { getHinglishBlock } from '@/lib/seo/hinglish-longtail';
import HinglishQueryBlock from '@/components/service/HinglishQueryBlock';
import { ogImage } from '@/lib/seo/og-image';
/* ══════════════════════════════════════════════════════════════════════════
   9 Oct 2026 — ADS LANDING UPGRADE, sirf /ro-service-in-patna ke liye.
   ──────────────────────────────────────────────────────────────────────────
   Owner: "ye page add pe show hoga" — Google Ads (AW-610913435) ka landing
   page yahi hai. Reference diya: rosaleandservices.com/ro-service-in-patna/

   Live scan 9 Oct:   rosale 3,366 words / 37 images / 2 schema
                      HUM    2,988 words /  5 images / 26 schema
   Content me hum aage the, DIKHNE me peeche. Isliye ye 6 visual block.

   🔴 Ye sab `isAdsLanding` ke peeche gated hain. Baaki 6 intent pages
      (ro-repair-patna, ro-amc-patna, ...) bilkul waise ke waise hain —
      ek pixel nahi badla. Owner: "purana content mai kuch gadbadi nhi karna"
   ══════════════════════════════════════════════════════════════════════════ */
import AdsHeroBanner from '@/components/service/AdsHeroBanner';
import NearMeBlock from '@/components/service/NearMeBlock';
/* 🔴 3 Nov 2026 — sirf /ro-service-centre-patna par. Dekho component ka
   comment: /ro-service-in-patna ko jaan-boojh kar nahi chhua. */
import CentreAreaGrid from '@/components/service/CentreAreaGrid';
/* 🔴 4 Nov 2026 — kwscan: INTENT ke 19 money keyword sirf body me the.
   Ab har ek apni sahi page par H2 me. Dekho component ka comment. */
import MoneyKeywordBlock from '@/components/service/MoneyKeywordBlock';
/* 🔴 3 Nov 2026 — is page par brand ke naam 25+ baar aate hain. Ads appeal
   reject hone ke baad naapa gaya ki yahan koi disclaimer nahi tha.
   Compact version — uske saare vaakye 60 char se chhote hain. */
import BrandNoticeCompact from '@/components/service/BrandNoticeCompact';
/* 13 Oct 2026 — /ro-installation-patna par 6 installation phrase heading me
   nahi the (water purifier installation near me/Patna, RO fitting Patna,
   new RO installation, installation cost/service Patna). Naya block. */
import IntentKeywordBlock from '@/components/service/IntentKeywordBlock';
/* 13 Oct 2026 — 72-keyword gap scan me 50 KAHIN NAHI mile. Sabse bada gap
   Hinglish ("ro mistri", "ro wala"), time ("24 hour", "sunday"), aur shop
   ("ro shop near me"). Naye page nahi banaye — doorway/scaled-content policy.
   Naya block, purana kuch nahi badla. */
import ExtraKeywordBlock from '@/components/service/ExtraKeywordBlock';
import ServicePriceGrid from '@/components/service/ServicePriceGrid';
import PatnaRateCheck, { type RateCheckArea } from '@/components/service/PatnaRateCheck';
import WhyChooseGrid from '@/components/service/WhyChooseGrid';
import BrandCallCards from '@/components/service/BrandCallCards';
import AmcQuickCards from '@/components/service/AmcQuickCards';
import ReviewShowcase from '@/components/home/ReviewShowcase';
import { tdsBand } from '@/lib/seo/area-depth';
/* 10 Oct 2026 — banner aur card ki images ab admin se badalti hain. */
import { getSiteImages, getRateCard, getGbpSettings } from '@/lib/settings';

export const revalidate = 86400;

/** Only these six slugs exist at this level. */
export function generateStaticParams() {
  return SERVICE_INTENTS.map((s) => ({ intent: s.slug }));
}

/**
 * The guard that makes a root-level dynamic segment safe. Without this, any
 * unmatched top-level URL would be rendered by this route instead of 404ing.
 */
/**
 * 🔴🔴 11 Oct 2026 — `false` se `true` kiya gaya. Wajah padh lena.
 *
 * Pehle `dynamicParams = false` tha. Soch achhi thi: list ke bahar ka koi
 * slug render hi na ho. Par uska ek ghaatak side-effect tha:
 *
 *   admin panel se banner ya part-rate badlo
 *        → API `revalidateTag('settings')` chalata hai
 *        → in pages ka prerender cache se ud jaata hai
 *        → `dynamicParams = false` ki wajah se Next unhe DOBARA nahi banata
 *        → /ro-service-in-patna aur baaki 6 intent pages PERMANENT 404
 *
 * Yaani jis din owner banner badalta, usi din uska Google Ads landing page
 * (jahan ka paisa lagta hai) mar jaata — aur naye deploy ke bina wapas nahi
 * aata. Test me live `next start` par ye hu-ba-hu hota dikha.
 *
 * Ab `true` hai, par suraksha bilkul utni hi hai: neeche page me pehle se
 * `if (!intent) notFound();` likha hai (guard #3). Koi ulta-seedha slug aaye
 * to wahi asli 404 deta hai. Farak sirf itna ki ab ye saat pages cache saaf
 * hone par apne aap dobara ban jaate hain.
 *
 * verify-service-intent.sh me `/some-random-url` ka 404 test isi liye hai —
 * wo ab bhi pass hota hai.
 */
export const dynamicParams = true;

export function generateMetadata({ params }: { params: { intent: string } }): Metadata {
  const intent = getIntent(params.intent);
  if (!intent) return { title: 'Not Found' };

  /*
    title.absolute — 18 Sep 2026.

    Measured on the SERP for "ro service in patna": 4 of the 7 pages that
    outrank us carry the phone number inside the <title>:

      roservicecentrepatna.in  "RO Service Centre Patna @7880004551/RO Repair"
      rocareindia.com          "RO Service Patna @9311587744 | Water Purifier…"
      rocarepoint.in           "RO Service in Patna@8920748252 | RO Service Near Me"
      aquaglowroservice.in     "…Ro On rent In Patna @7033653521 - AquaGlow"

    On a mobile SERP for an emergency "no water" search, a visible number is
    a call that never needs the page to load — that IS the transaction.

    The blocker was character budget: the layout appends " | Aqua Perl" (12
    chars), which pushed title + phone past the 60-char mark where Google
    rewrites ~55% of titles. `absolute` drops the suffix, so intent titles
    land at 47-57 chars including the number — inside the 51-55 window Zyppy
    measured as the lowest rewrite rate.
  */
  return {
    title: { absolute: `${intent.title} · ${CONTACT.primaryPhone}` },
    description: intent.description,
    keywords: intent.keywords,
    alternates: { canonical: intent.path },
    openGraph: {
      title: intent.title,
      description: intent.description,
      url: `${BRAND.url}${intent.path}`,
      type: 'website',
      images: ogImage(),
    },
    other: {
      'geo.region': 'IN-BR',
      'geo.placename': 'Patna',
      'geo.position': `${CONTACT.geo.lat};${CONTACT.geo.lng}`,
      ICBM: `${CONTACT.geo.lat}, ${CONTACT.geo.lng}`,
    },
  };
}

export default async function ServiceIntentPage({ params }: { params: { intent: string } }) {
  /* 18 Oct 2026 — Google rating/review count ab admin se (site_settings → gbp). */
  const gbp = await getGbpSettings();
  const intent = getIntent(params.intent);

  /* Ads landing page — sirf isi slug par extra visual blocks lagte hain. */
  const isAdsLanding = params.intent === 'ro-service-in-patna';
  /* Naya centre page — isko poora area + brand link grid milta hai. */
  const isCentrePage = params.intent === 'ro-service-centre-patna';

  /* Admin-editable images. DB na chale to code ke default aate hain. */
  const [siteImages, rateCard] = await Promise.all([getSiteImages(), getRateCard()]);


  /* Rate-check tool ka data. Har area ka APNA TDS, apna response time —
     yahi wo cheez hai jo koi competitor copy nahi kar sakta, kyunki unke
     area pages me koi area-specific number hai hi nahi (99.3% identical). */
  const rateCheckAreas: RateCheckArea[] = isAdsLanding
    ? SERVICE_AREAS.map((a) => ({
        slug: a.slug,
        name: a.name,
        tdsRange: a.tdsRange,
        responseMin: a.responseMin,
        band: tdsBand(a.tdsRange),
        commonRepair: a.commonRepair,
        pincode: a.pincodes[0] ?? '800001',
      }))
    : [];
  if (!intent) notFound();

  /* 🔴 26 Oct 2026 — price table ab ADMIN ke rate card se banti hai.
     Pehle `intent.prices` seedha render hoti thi aur wo HARDCODED thi —
     isliye /admin/rates me rate badalne par ye table nahi badalti thi.
     Jis row ka `rateKey` hai wo ab admin se aata hai; baaki waise ke waise.
     🔴 Ye line `if (!intent) notFound()` ke BAAD honi chahiye — pehle maine
        upar daal di thi aur tsc ne pakda: "'intent' is possibly 'null'".
     Wajah poori: src/lib/seo/rate-overrides.ts */
  const prices = applyRatesToRows(intent.prices, rateCard);

  /* 26 Oct 2026 — Hinglish long-tail block (null ho sakta hai, tab kuch
     render nahi hota). `notFound()` ke BAAD hi, warna intent null ho sakta
     hai — wahi galti pehle rate card me ho chuki hai. */
  const hinglish = getHinglishBlock(intent.slug);

  const related = intent.related
    .map((slug) => SERVICE_INTENTS.find((s) => s.slug === slug))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  /* Link into the area graph. These pages are city-wide, so they point at the
     busiest localities rather than trying to list all 55 — a wall of 55 links
     helps nobody and looks like a link farm. */
  const topAreas = SERVICE_AREAS.slice(0, 12);
  const topBrands = SERVICED_BRANDS.slice(0, 10);
  /* Same reason as the area pages: these seven carried zero photographs. */
  const shots = serviceShots(intent.h1);

  return (
    <>
      <script {...jsonLd([
        /*
          Organization + WebSite added 18 Sep 2026.

          Measured on the seven pages that outrank us for "ro service in patna":
            rocareindia          Organization ✅
            roservicecentrepatna Organization ✅  WebSite ✅  SearchAction ✅
            aquaglowroservice    Organization ✅  WebSite ✅  SearchAction ✅
            rocarepoint          Organization ✅
            rokadoctor (us)      neither, on any page except the homepage

          Organization is what ties every page to one entity in Google's
          Knowledge Graph — without it each URL looks like a standalone
          document. WebSite + SearchAction is what makes the sitelinks search
          box eligible. Both were already written in schema.ts and used on the
          homepage only; the 7 intent pages and 73 area pages shipped without
          them, which is the single biggest schema gap the scan found.
        */
        organizationSchema(),
        websiteSchema(),
        localBusinessSchema({
          name: SERVICE.city,
          pincodes: [CONTACT.address.pincode],
          lat: CONTACT.geo.lat,
          lng: CONTACT.geo.lng,
          path: intent.path,
        }, gbp),
        faqSchema(intent.faqs),
        breadcrumbSchema([
          { name: 'Home', url: '/' },
          { name: 'Water Purifier Repair Patna', url: '/service-patna' },
          { name: intent.h1, url: intent.path },
        ]),
        ...imageObjectSchema(shots, BRAND.url, intent.path),
        howToSchema({
          name: `${intent.h1} — how the job is done`,
          description: intent.description,
          totalTime: intentDuration(intent),
          steps: intent.steps.map((s) => ({ name: s.title, text: s.detail })),
        }),
        {
          '@context': 'https://schema.org',
          '@type': 'Service',
          '@id': `${BRAND.url}${intent.path}/#service`,
          serviceType: intent.serviceType,
          name: intent.h1,
          description: intent.description,
          /* 🔴 ENTITY REFERENCE (deep audit, 17 Dec). Pehle yahan bina @id ka
             ek alag LocalBusiness node banta tha, alag naam ke saath. 150-page
             crawl me isi wajah se 4 alag business NAAM mile:
                 127×  Aqua Perl RO Service Patna   ← asli entity
                  83×  Aqua Perl                    ← bina @id ka stub
                  53×  Aqua Perl RO Service Centre  ← bina @id ka stub
             Google JSON-LD nodes ko @id se jodta hai. Bina @id ke stub ek
             naya, adhoora business ban jaata hai. Ab wahi @id aur wahi naam
             hai, isliye sab ek hi entity me mil jaate hain. */
          provider: {
            '@type': 'LocalBusiness',
            '@id': `${BRAND.url}/#localbusiness`,
            name: `${BRAND.name} RO Service Patna`,
            telephone: `+91${CONTACT.primaryPhone}`,
            url: BRAND.url,
          },
          areaServed: {
            '@type': 'City',
            name: 'Patna',
            containedInPlace: { '@type': 'State', name: 'Bihar' },
          },
          offers: {
            '@type': 'AggregateOffer',
            priceCurrency: 'INR',
            lowPrice: String(intent.priceFrom),
            highPrice: String(intent.priceTo),
            offerCount: String(prices.length),
            availability: 'https://schema.org/InStock',
          },
        },
      ])} />

      <main className="bg-white">
        {/* 🆕 9 Oct 2026 — Ads landing hero. Sirf /ro-service-in-patna par.
            Phone number asli <a href="tel:"> hai, image ke andar nahi —
            tabhi mobile par tap hota hai aur Google use padh sakta hai. */}
        {isAdsLanding && (
          <AdsHeroBanner
            h1={intent.h1}
            areaCount={SERVICE_AREAS.length}
            brandCount={SERVICED_BRANDS.length}
            image={siteImages.adsHero}
          />
        )}

        {/* ── Breadcrumb ── */}
        <nav aria-label="Breadcrumb" className="border-b border-navy-50 bg-navy-50/50">
          <ol className="container mx-auto flex flex-wrap gap-2 px-4 py-3 text-sm">
            <li><Link href="/" className="text-navy-600 hover:text-aqua-600">Home</Link></li>
            <li className="text-slate-300">/</li>
            <li><Link href="/service-patna" className="text-navy-600 hover:text-aqua-600">Water Purifier Repair Patna</Link></li>
            <li className="text-slate-300">/</li>
            <li className="font-medium text-muted">{intent.h1}</li>
          </ol>
        </nav>

        {/* ── Hero ── */}
        <section className="bg-navy-gradient py-12 text-white md:py-16">
          <div className="container mx-auto grid gap-10 px-4 [&>*]:min-w-0 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <h1 className="font-display text-3xl font-extrabold leading-tight md:text-5xl">
                {intent.h1}
              </h1>
              <p className="mt-3 text-lg font-semibold text-aqua-200">{intent.lede}</p>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={CONTACT.primaryTel}
                  className="rounded-xl bg-cta-green px-6 py-3.5 font-bold text-white shadow-lg transition hover:bg-cta-greenDark"
                >
                  📞 Call {CONTACT.primaryPhone}
                </a>
                <a
                  href={CONTACT.whatsappLink(`Hi Aqua Perl, mujhe ${intent.h1} chahiye.`)}
                  className="rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 font-bold text-white transition hover:bg-white/20"
                >
                  WhatsApp
                </a>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {[
                  { k: 'Visit charge', v: `₹${SERVICE.visitCharge}` },
                  { k: 'Response', v: SERVICE.responseTime },
                  { k: 'Warranty', v: `${SERVICE.warrantyDays} days` },
                ].map((x) => (
                  <div key={x.k} className="rounded-xl border border-white/15 bg-white/5 px-4 py-3">
                    <p className="text-xs uppercase tracking-wide text-navy-200">{x.k}</p>
                    <p className="font-display text-xl font-extrabold text-white">{x.v}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white p-1 shadow-2xl">
              <QuickBookForm gbp={gbp} />
            </div>
          </div>
        </section>

        {/* ── Intro ── */}
        <section className="py-12 md:py-14">
          <div className="container mx-auto max-w-3xl px-4">
            {intent.intro.map((p) => (
              <p key={p.slice(0, 40)} className="mb-4 text-[17px] leading-relaxed text-navy-700">
                {p}
              </p>
            ))}
            <TrustBadges variant="row" className="mt-6" gbp={gbp} />
            {isAdsLanding && (
              <p className="mt-6 rounded-2xl bg-aqua-50 p-4 text-sm leading-relaxed text-navy-700 ring-1 ring-aqua-100">
                <strong>Jaldi me hain?</strong> Neeche &ldquo;Call karne se pehle apna rate dekh
                lijiye&rdquo; wala box kholiye &mdash; apna mohalla aur dikkat chuniye, rate turant
                dikh jayega. Ya seedha{' '}
                <a href={CONTACT.primaryTel} data-analytics="ads-intro-call"
                   className="font-black text-aqua-700 underline decoration-2 underline-offset-2">
                  {CONTACT.primaryPhone}
                </a>{' '}par call kijiye.
              </p>
            )}
          </div>
        </section>

        {/* ── Steps (mirrors the HowTo schema exactly) ── */}
        <section className="bg-sand-100 py-12 md:py-16">
          <div className="container mx-auto px-4">
            <h2 className="mb-2 text-center font-display text-3xl font-extrabold text-navy-700">
              {intent.h1} — what the job actually involves
            </h2>
            <p className="mx-auto mb-10 max-w-2xl text-center text-muted">
              Step by step, in the order it is done — so you can check that it was.
            </p>

            <ol className="mx-auto max-w-3xl space-y-4">
              {intent.steps.map((s, i) => (
                <li key={s.title} className="flex gap-4 rounded-2xl border border-navy-100 bg-white p-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-aqua-100 font-display text-base font-extrabold text-aqua-700">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-bold text-navy-700">
                      {s.title}
                      {/* 🔴 9 Oct 2026 — isi space ke bina "address~2 min" jud jaata tha. */}
                      {s.minutes ? ' ' : ''}
                      {s.minutes ? (
                        <span className="ml-2 align-middle text-xs font-semibold text-muted">
                          ~{s.minutes} min
                        </span>
                      ) : null}
                    </h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-navy-600">{s.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ── Price table ── */}
        <section className="py-12 md:py-16">
          <div className="container mx-auto px-4">
            <h2 className="mb-2 text-center font-display text-3xl font-extrabold text-navy-700">
              What it costs in Patna
            </h2>
            <p className="mx-auto mb-9 max-w-2xl text-center text-muted">
              Real 2026 rates. Final price is confirmed on site and you approve it before any work starts.
            </p>

            <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-navy-100">
              <table className="w-full text-left text-sm">
                <thead className="bg-navy-700 text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Item</th>
                    <th className="px-4 py-3 font-semibold">Price</th>
                    <th className="hidden px-4 py-3 font-semibold md:table-cell">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {prices.map((row, i) => (
                    <tr key={row.item} className={i % 2 ? 'bg-sand-100' : 'bg-white'}>
                      <td className="px-4 py-3 font-semibold text-navy-700">
                        {row.item}
                        <span className="mt-1 block text-xs font-normal text-muted md:hidden">
                          {row.note}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-display font-extrabold text-cta-green">
                        {row.price}
                      </td>
                      <td className="hidden px-4 py-3 text-navy-600 md:table-cell">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {isAdsLanding && <ServicePriceGrid images={siteImages} rates={rateCard} />}

        {/* 🆕 Sabse alag hissa — koi competitor ye bana hi nahi sakta,
            kyunki unke paas per-area TDS data hai hi nahi. */}
        {isAdsLanding && <PatnaRateCheck areas={rateCheckAreas} />}

        {/* ── Signals ── */}
        <section className="bg-navy-50 py-12 md:py-16">
          <div className="container mx-auto px-4">
            <h2 className="mb-9 text-center font-display text-3xl font-extrabold text-navy-700">
              How to tell you need {intent.h1.replace(' in Patna', '')} in Patna
            </h2>
            <div className="mx-auto grid max-w-4xl gap-3 md:grid-cols-2">
              {intent.signals.map((s) => (
                <div key={s.sign} className="rounded-xl border border-navy-100 bg-white p-4">
                  <p className="font-semibold text-navy-700">{s.sign}</p>
                  <p className="mt-1 text-sm leading-relaxed text-navy-600">{s.meaning}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Watch out ── */}
        <section className="py-12 md:py-16">
          <div className="container mx-auto max-w-3xl px-4">
            <h2 className="mb-3 font-display text-3xl font-extrabold text-navy-700">
              {intent.h1} — where people get overcharged
            </h2>
            <p className="mb-7 text-muted">
              This costs us work sometimes. We would rather you knew.
            </p>
            <ul className="space-y-3">
              {intent.watchOut.map((w) => (
                <li key={w.slice(0, 40)} className="flex gap-3 rounded-xl border-l-4 border-orange-400 bg-orange-50 p-4">
                  <span aria-hidden="true" className="text-lg">⚠️</span>
                  <p className="text-[15px] leading-relaxed text-navy-700">{w}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <AreaWorkProof
          shots={shots}
          heading={`${intent.h1} — kaam kaisa dikhta hai`}
          sub="Har visit pe TDS test, har badla part aapke haath me."
        />

        {isAdsLanding && <WhyChooseGrid images={siteImages} />}
        {isAdsLanding && <AmcQuickCards />}
        {/* 🔴 Brand cards par SIRF hamara number. Paid click brand ke
            helpline par nahi jaana chahiye. */}
        {isAdsLanding && <BrandCallCards brands={SERVICED_BRANDS} />}
        {isAdsLanding && <ReviewShowcase gbp={gbp} />}
        {isAdsLanding && <NearMeBlock />}
        {/* 🔴 Ads landing par poora BrandCallCards disclaimer pehle se hai,
            isliye wahan dobara nahi. Baaki intent page par yahan. */}
        {!isAdsLanding && (
          <div className="container mx-auto px-4 pb-10">
            <BrandNoticeCompact />
          </div>
        )}
        {intent.moneyBlock?.length ? <MoneyKeywordBlock items={intent.moneyBlock} /> : null}

        {isCentrePage && <CentreAreaGrid />}

        {params.intent === 'ro-installation-patna' && (
          <IntentKeywordBlock variant="install" />
        )}


        {params.intent === 'commercial-ro-service-patna' && (

          <ExtraKeywordBlock variant="commercial" />

        )}

        {/* ── FAQ (mirrors FAQPage schema) ── */}
        <FaqAccordion faqs={intent.faqs} title={`${intent.h1} — common questions`} />

        {/* ── Internal graph: areas ── */}
                {/* 🔴 25 Oct 2026 — "{service} near me" ka apna H2.
            Naap: ro repair near me / ro amc near me / ro filter change near me
            wagairah SIRF body-H3 me the, kisi page ke H2 ya title me nahi.
            Sterling Sky (8,186 business): "near me" title/header me rakhne se
            LOCAL ORGANIC uthta hai (Map Pack nahi — wo proximity + GBP hai).
            Jo site owner ne dikhayi (rocareindia, Gurgaon) uska title hi
            "...|Water Purifier Service Near Me" hai — wo Map Pack me aa hi
            nahi sakti, wo ORGANIC me aati hai.
            Har page par EK hi near-me keyword — cannibalization se bachne ke
            liye. Wajah poori: src/lib/seo/service-intent-data.ts */}
        <section className="border-t border-navy-50 bg-white py-12">
          <div className="container mx-auto max-w-3xl px-4">
            <h2 className="font-display text-2xl font-extrabold text-navy-700">
              {intent.nearMe.heading}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              {intent.nearMe.body}
            </p>
            <ul className="mt-4 space-y-2">
              {intent.nearMe.points.map((pt) => (
                <li key={pt} className="flex gap-2 text-sm leading-relaxed text-navy-700">
                  <span className="mt-[2px] text-aqua-600">&bull;</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 26 Oct 2026 — Hinglish long-tail block. Sirf un 2 intent par aata
            hai jinko gap-scan me phrase mila: ro-service-in-patna aur
            ro-repair-patna. Baaki intent par kuch render nahi hota.
            Wajah + poori list: src/lib/seo/hinglish-longtail.ts */}
        {hinglish && <HinglishQueryBlock block={hinglish} />}

<section className="py-12 md:py-14">
          <div className="container mx-auto px-4">
            <h2 className="mb-2 text-center font-display text-2xl font-extrabold text-navy-700">
              We cover all of Patna
            </h2>
            <p className="mb-7 text-center text-sm text-muted">
              {SERVICE_AREAS.length} localities with area-specific water data and response times.
            </p>
            <div className="mx-auto flex max-w-4xl flex-wrap justify-center gap-2">
              {topAreas.map((a) => (
                <Link
                  key={a.slug}
                  href={areaPath(a.slug)}
                  className="rounded-full border border-navy-100 bg-white px-4 py-2 text-sm font-semibold text-navy-600 transition hover:border-aqua-300 hover:text-aqua-600"
                >
                  {a.name}
                </Link>
              ))}
              <Link
                href="/service-patna"
                className="rounded-full bg-navy-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-navy-600"
              >
                All {SERVICE_AREAS.length} areas →
              </Link>
            </div>
          </div>
        </section>

        {/* ── Internal graph: brands ── */}
        <section className="bg-sand-100 py-12 md:py-14">
          <div className="container mx-auto px-4">
            <h2 className="mb-7 text-center font-display text-2xl font-extrabold text-navy-700">
              {intent.h1} for every brand
            </h2>
            <div className="mx-auto flex max-w-4xl flex-wrap justify-center gap-2">
              {topBrands.map((b) => (
                <Link
                  key={b.slug}
                  href={`/service-patna/brand/${b.slug}`}
                  className="rounded-full border border-navy-100 bg-white px-4 py-2 text-sm font-semibold text-navy-600 transition hover:border-aqua-300 hover:text-aqua-600"
                >
                  {b.name.split(' (')[0]}
                </Link>
              ))}
              <Link
                href="/service-patna/brand"
                className="rounded-full bg-navy-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-navy-600"
              >
                All brands →
              </Link>
            </div>
          </div>
        </section>

        {/* ── Related services ── */}
        <section className="py-12 md:py-16">
          <div className="container mx-auto px-4">
            <h2 className="mb-8 text-center font-display text-2xl font-extrabold text-navy-700">
              Other RO services in Patna
            </h2>
            <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={r.path}
                  className="group rounded-2xl border border-navy-100 bg-white p-5 transition hover:border-aqua-300 hover:shadow-card-hover"
                >
                  <h3 className="font-display text-lg font-bold text-navy-700 group-hover:text-aqua-600">
                    {r.h1}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-navy-600">{r.lede}</p>
                  <span className="mt-3 inline-block text-sm font-bold text-aqua-600">Dekho →</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ── Final CTA ── */}
        <section className="bg-navy-gradient py-14 text-white">
          <div className="container mx-auto px-4 text-center">
            <h2 className="font-display text-2xl font-extrabold md:text-3xl">
              {intent.h1} — book abhi
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-navy-200">
              Call karo ya WhatsApp — {SERVICE.responseTime} me technician, ₹{SERVICE.visitCharge} visit charge.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <a
                href={CONTACT.primaryTel}
                className="rounded-xl bg-cta-green px-7 py-3.5 font-bold text-white shadow-lg transition hover:bg-cta-greenDark"
              >
                📞 {CONTACT.primaryPhone}
              </a>
              <a
                href={CONTACT.secondaryTel}
                className="rounded-xl border border-white/25 bg-white/10 px-7 py-3.5 font-bold text-white transition hover:bg-white/20"
              >
                📞 {CONTACT.secondaryPhone}
              </a>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
