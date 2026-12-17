/**
 * HOMEPAGE — SERVICE-FIRST.
 *
 * Business reality: Patna service calls generate the revenue; spare-part
 * orders are a small minority. So the page is ordered by money, not by
 * feature parity:
 *
 *   1. Service hero (₹200 hook + call/WhatsApp)
 *   2. Trust bar
 *   3. Booking form            ← primary conversion
 *   4. Services we provide
 *   5. Transparent pricing vs competitors
 *   6. Area coverage           ← internal links to 6 area pages
 *   7. Brands we repair        ← internal links to 8 brand pages
 *   8. How it works
 *   9. Testimonials
 *  10. Shop strip              ← e-commerce, deliberately below the fold
 *  11. FAQ (FAQPage schema)
 */
import type { Metadata } from 'next';
import Link from 'next/link';

import ServiceHero from '@/components/home/ServiceHero';
import { getSiteImages, getGbpSettings } from '@/lib/settings';
import TrustBar from '@/components/home/TrustBar';
import ProofStats from '@/components/home/ProofStats';
import ReviewShowcase from '@/components/home/ReviewShowcase';
import ProblemSolver from '@/components/home/ProblemSolver';
import RealWork from '@/components/home/RealWork';
import ServiceBookingForm from '@/components/home/ServiceBookingForm';
import QuickBookForm from '@/components/home/QuickBookForm';
import PriceComparison from '@/components/home/PriceComparison';
import AreaCoverage from '@/components/home/AreaCoverage';
import HowItWorks from '@/components/home/HowItWorks';
import Testimonials, { REVIEWS } from '@/components/home/Testimonials';
import ShopStrip from '@/components/home/ShopStrip';
import FaqAccordion from '@/components/home/FaqAccordion';
import SearchAnswers from '@/components/home/SearchAnswers';
import NearMeBlock from '@/components/service/NearMeBlock';
/* NearMeLongTail ki `home` variant ab homepage par render NAHI hoti —
   wajah neeche <NearMeBlock /> ke paas likhi hai (GSC data).
   Component zinda hai aur area + brand page par chal raha hai:
   src/components/service/NearMeLongTail.tsx */
import BrandLogoGrid from '@/components/home/BrandLogoGrid';
import LocalMapSection from '@/components/home/LocalMapSection';
import BusinessPolicyBlock from '@/components/home/BusinessPolicyBlock';
import { searchAnswerFaq } from '@/lib/seo/search-queries';

import { buildMetadata } from '@/lib/seo/metadata';
import {
  localBusinessSchema, websiteSchema, organizationSchema, faqSchema, reviewSchema, jsonLd,
} from '@/lib/seo/schema';
import { SERVICED_BRANDS } from '@/lib/seo/patna-service-data';
import { BRAND, CONTACT, SERVICE } from '@/lib/constants';
import { getSlotAvailability } from '@/lib/social-proof';
import { prisma } from '@/lib/db/prisma';

/**
 * Revalidate every 10 minutes rather than hourly, because the page now shows
 * live slot availability. An hour-stale slot count is worse than none at all.
 */
/* 🔴 4 Nov 2026 — ISR timer badhaya (Vercel CPU 90% se bachne ke liye).
 * Vercel Hobby: Fluid Active CPU 3h 37m / 4h = 90%. 100% par project
 * PAUSE ho jaata hai aur Vercel ke docs ke mutabik 30 din tak paused
 * rehta hai. Naap: 155K invocation me 82K ISR write — yaani har doosri
 * call page dobara bana rahi thi.
 *
 * 🔴 Content purana NAHI hoga: admin se product/rate/banner badalne par
 *    code revalidatePath()/revalidateTag() chalata hai, jo cache turant
 *    todta hai. Timer sirf tab chalta hai jab kuch badla hi nahi.
 *    Ye verify-rate-sync aur verify-banner-upload se jaancha gaya hai.
 *
 * 3600 sec = 1 ghanta. Homepage ka data (GBP, banner, rate) sab
 * revalidateTag('settings') se turant toota jaata hai.
 * Bachat: 4,320 -> 720 regen prati mahina.
 */
export const revalidate = 3600;

/**
 * Today's remaining service slots, derived from real bookings.
 *
 * Deliberately NOT a fake countdown. Invented urgency is transparent to anyone
 * who reloads the page, and it undermines every genuine trust signal around
 * it. This counts actual service requests created today against a real daily
 * capacity, and simply says nothing when the database is unreachable.
 */
async function getTodaySlots() {
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const booked = await prisma.serviceRequest.count({
      where: { createdAt: { gte: start } },
    });
    return getSlotAvailability(booked);
  } catch {
    return { available: true, slotsLeft: 0, message: '', urgent: false };
  }
}

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    entityType: 'STATIC_PAGE',
    path: '/',
    fallback: {
      /*
        18 Sep 2026 — moved OFF "RO Service in Patna".

        That exact phrase was in the title of four of our pages at once
        (/, /service-patna, /ro-service-in-patna, /ro-services-patna). Google
        then has to choose a canonical for the query and split the signal
        across the rest. rosaleandservices.com, which outranks us, points its
        homepage at "RO Service Near Me" and its /ro-service-in-patna page at
        the city phrase — two queries, no internal fight.

        "ro service near me" returns 10 autocomplete variants and we rank for
        none of them, so the homepage now owns it and the dedicated page keeps
        "RO Service in Patna" to itself.
      */
      /* 🔴 REVISED (deep audit) — upar wali theory ko GSC ne galat saabit kiya.
         ═══════════════════════════════════════════════════════════════════
         3 mahine ka GSC data, query contains "ro service near me", Pages tab:

             PAGE                  "near me" page par   IMPR    CLICK    CTR
             /service-patna                0             457      15   3.28%
             /ro-service-in-patna         23             638      13   2.04%
             /ro-services-patna           20             323       8   2.48%
             /  (homepage)                33           1,389       3   0.22%

         Jis page par "near me" EK BAAR BHI NAHI likha wahi #1 hai. Homepage,
         jis par 33 baar likha hai aur jiske paas sabse zyada impression
         hain, sabse kam click laata hai.

         Google "near me" ko page par dhoondta hi nahi — wo phrase hata kar
         searcher ki location daal deta hai (Mueller). Top-3 ranking pages me
         sheher ka naam 85% me hota hai, "near" shabd sirf 20% me
         (RicketyRoo 2026). Title ki jagah brand + sheher + asli hook ko do.

         Head keyword "RO Service in Patna" ka AKELA maalik ab
         /ro-service-in-patna hai — GSC: 19 click / 742 impression, saaf
         leader. Homepage brand + offer ka maalik hai. */
      title: `${BRAND.name} — RO Service in Patna · ₹${SERVICE.visitCharge} Visit, 90 Min`,
      description:
        'Expert RO repair & installation across Patna at ₹200 visit charge — others charge ₹350+. All brands, 90-min response, 30-day warranty. Call 8969821440.',
      keywords: [
        'RO service in Patna', 'RO repair Patna', 'water purifier service Patna',
        'RO service in Patna', 'RO technician Patna', 'RO installation Patna',
        'Kent RO service Patna', 'Aquaguard service Patna', 'RO AMC Patna',
        'water purifier repair in Patna',
      ],
    },
  });
}

const SERVICES = [
  { icon: '🔧', title: 'RO Repair', desc: 'No water, low flow, leakage, noise, bad taste — diagnosed and fixed on site.', price: 'From ₹350' },
  { icon: '🛠️', title: 'New Installation', desc: 'Wall mounting, plumbing, tap fitting and TDS calibration by trained fitters.', price: 'From ₹500' },
  { icon: '💧', title: 'Filter & Membrane Change', desc: 'Genuine sediment, carbon, RO membrane and UV lamp replacement.', price: 'From ₹350' },
  { icon: '📋', title: 'Annual Maintenance (AMC)', desc: 'Scheduled visits with filters included. Cheaper than paying per service.', price: 'From ₹1,499/yr', href: '/amc-plans' },
  { icon: '🧪', title: 'Water TDS Testing', desc: 'Free TDS check before and after purification on every visit.', price: 'FREE' },
  { icon: '📦', title: 'Uninstall & Shifting', desc: 'Safe removal and reinstallation when you move home or office.', price: 'From ₹399' },
];

const FAQS = [
  { q: 'What is the RO service visit charge in Patna?',
    a: `Our technician visit charge anywhere in Patna is only ₹${SERVICE.visitCharge} — most other providers in Patna charge ₹350 to ₹399. The ₹${SERVICE.visitCharge} covers complete inspection, TDS testing and diagnosis. Repair parts and labour are quoted separately and only carried out after you approve.` },
  { q: 'How quickly will a technician reach my home?',
    a: `For calls placed before 5 PM we typically reach within ${SERVICE.responseTime} on the same day. Kankarbagh and Boring Road are usually under an hour because we station technicians there. For emergencies call ${CONTACT.primaryPhone} directly.` },
  { q: 'Which RO brands do you repair?',
    a: 'All brands — Kent, Aquaguard (Eureka Forbes), Livpure, Pureit (HUL), AO Smith, Blue Star, Havells, Nasaka, Zero B, Tata Swach, and locally assembled units. Our technicians carry common spares for every major brand.' },
  { q: 'Do I need to pay anything in advance?',
    a: 'No advance payment. You pay only after the technician completes the work at your home. Cash, UPI and cards all accepted.' },
  { q: 'Do you give a warranty on repairs?',
    a: `Yes — a ${SERVICE.warrantyDays}-day service warranty on every repair. Replacement parts additionally carry 6 to 12 months manufacturer warranty depending on the component.` },
  { q: 'How much does an RO membrane replacement cost in Patna?',
    a: 'A genuine 75 GPD membrane costs ₹1,200–₹1,800 fitted, and a 100 GPD membrane ₹1,600–₹2,400. High-TDS areas like Danapur and Saguna More usually need the 100 GPD option. Exact price is confirmed on site before work begins.' },
  { q: 'Which areas of Patna do you cover?',
    a: 'All of Patna — Kankarbagh, Boring Road, Patliputra, Rajendra Nagar, Bailey Road, Danapur, Kadamkuan, Ashiana Nagar, Rajiv Nagar, Gola Road, Phulwari Sharif, Khagaul and everywhere within 25 km of the city.' },
  { q: 'Do you sell water purifiers and spare parts too?',
    a: 'Yes. We stock new RO purifiers, commercial plants and genuine spare parts, delivered across India. In Patna we also install what you buy from us.' },
];

/** Near-me block ke chips — sabse zyada search hone wale mohalle. */
const TOP_AREAS_FOR_NEARME = [
  'kankarbagh','boring-road','patliputra-colony','rajendra-nagar','danapur',
  'ashiana-nagar','kidwaipuri','digha','bailey-road','kadamkuan','gola-road','anisabad',
].map((slug) => ({
  name: slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' '),
  href: `/ro-service-patna/${slug}`,
}));

export default async function HomePage() {
  /* 18 Oct 2026 — Google rating/review count ab admin se (site_settings → gbp). */
  const gbp = await getGbpSettings();
  /* siteImages: admin ke /admin/site-images se aata hai. DB khaali ho to
     resolveSiteImages() code ke default laut aata hai — homepage kabhi
     khaali nahi dikhti. */
  const [slots, siteImages] = await Promise.all([getTodaySlots(), getSiteImages()]);
  return (
    <>
      <script {...jsonLd([
        organizationSchema(),
        websiteSchema(),
        localBusinessSchema(undefined, gbp),
        // Individual Review objects — AI engines (ChatGPT, Perplexity, Gemini)
        // read these when deciding which local business to name.
        reviewSchema(REVIEWS, gbp),
        /* Do FAQPage block: ek hamare apne FAQs ka, doosra un exact sawaalon
           ka jo log Google me type karte hain (autocomplete se liye gaye).
           Dono ka text page pe visible hai — schema aur dikhne wale content
           me farq nahi hai. */
        faqSchema([...FAQS, ...searchAnswerFaq().map((x) => ({ q: x.question, a: x.answer }))]),
      ])} />

      <main className="flex flex-col">
        {/* 1 — Service hero */}
        <ServiceHero image={siteImages.homeHero} gbp={gbp} />

        {/*
          2 — PROOF STATS, immediately under the hero.
          The site has 50 genuine reviews at 5.0★ (live-measured 12 Sep 2026).
          Inflating that count is off the table — it feeds aggregateRating, and
          Google's July 2026 review-snippet rules make fake counts a manual-action
          offence that strips structured data site-wide. So instead the rating is
          surrounded by the numbers that ARE large and ARE true: 2,400+ repairs,
          35 areas, 21 brands, years in Patna. Same honest data, far more weight.
        */}
        <ProofStats />

        {/*
          3 — REVIEWS, high on the page.
          Practitioners running 30-40% conversion on trades accounts consistently
          place a review carousel directly below the hero. Proof belongs at the
          point of doubt, not on a testimonials page nobody scrolls to.
        */}
        <ReviewShowcase gbp={gbp} />

        {/* 4 — Trust signals */}
        <TrustBar />

        {/* 5 — PROBLEM SOLVER: customer ki asli bhasha mein */}
        <ProblemSolver />

        {/* 3 — BOOKING FORM: the primary conversion point */}
        <section id="book-service" className="relative overflow-hidden bg-navy-700 py-14 md:py-16">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_22%,rgba(6,182,212,.26),transparent_55%)]" />
          <div className="container relative mx-auto grid gap-10 px-4 lg:grid-cols-2 lg:items-center">
            <div className="text-white">
              <h2 className="font-display text-3xl font-extrabold leading-tight md:text-4xl">
                Book a Technician in 40 Seconds
              </h2>
              <p className="mt-4 max-w-lg text-lg text-navy-100">
                Fill the form and we call you back within 30 minutes to confirm your slot.
                No advance payment — pay ₹{SERVICE.visitCharge} only after the technician arrives.
              </p>

              <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                {['All brands serviced', 'Genuine spare parts', 'Same-day visit', `${SERVICE.warrantyDays}-day warranty`].map((f) => (
                  <li key={f} className="flex items-center gap-3 text-navy-50">
                    <svg className="h-5 w-5 shrink-0 text-aqua-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
                      <path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 111.4-1.4l3.8 3.8 6.8-6.8a1 1 0 011.4 0z" clipRule="evenodd" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap gap-3">
                <a href={CONTACT.primaryTel} className="rounded-xl bg-cta-green px-6 py-3.5 font-bold text-white transition hover:bg-cta-greenDark">
                  📞 {CONTACT.primaryPhone}
                </a>
                <a href={CONTACT.secondaryTel} className="rounded-xl bg-white/12 px-6 py-3.5 font-bold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/22">
                  📞 {CONTACT.secondaryPhone}
                </a>
              </div>
            </div>

            {/*
              Two forms, two intents. QuickBookForm asks for three fields and
              is for the visitor who has not decided yet — three-or-fewer-field
              forms convert ~25% better, and each extra field costs 5-11%. The
              full ServiceBookingForm stays available underneath for anyone who
              wants to pick a date and slot themselves.
            */}
            <div className="space-y-4">
              <QuickBookForm
                slotsLeft={slots.slotsLeft}
                urgent={slots.urgent}
                slotMessage={slots.message}
                gbp={gbp}
              />
              <details className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                <summary className="cursor-pointer text-sm font-bold text-white">
                  Poori details bharni hain? (date, time slot, address)
                </summary>
                <div className="mt-4">
                  <ServiceBookingForm />
                </div>
              </details>
            </div>
          </div>
        </section>

        {/* 4 — Services */}
        <section className="py-14 md:py-16">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="font-display text-2xl font-extrabold text-navy-700 md:text-3xl">
                Complete RO Solutions in Patna
              </h2>
              <p className="mt-2 text-muted">
                Every water purifier problem handled at your doorstep by trained technicians.
              </p>
            </div>

            <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {SERVICES.map((s) => {
                const inner = (
                  <>
                    <span className="grid h-12 w-12 place-items-center rounded-xl bg-aqua-50 text-2xl">{s.icon}</span>
                    <h3 className="mt-4 font-display text-lg font-bold text-navy-700">{s.title}</h3>
                    <p className="mt-2 text-sm text-muted">{s.desc}</p>
                    <p className="mt-3 text-sm font-bold text-cta-green">{s.price}</p>
                  </>
                );
                return s.href ? (
                  <Link key={s.title} href={s.href} className="rounded-2xl border border-navy-100 p-6 transition hover:-translate-y-1 hover:border-aqua-400 hover:shadow-card-hover">
                    {inner}
                  </Link>
                ) : (
                  <div key={s.title} className="rounded-2xl border border-navy-100 p-6">{inner}</div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6 — Pricing vs competitors */}
        <PriceComparison />

        {/* 7 — Real work proof */}
        <RealWork />

        {/* 6 — Area coverage (internal links) */}
        <AreaCoverage />

        {/* Brand logo grid — 28 Sep 2026.
            Owner ne 10 asli brand logo diye. Ye grid 10 naye internal link
            bhi deta hai (har logo apne brand page pe), jo un pages ki crawl
            demand badhata hai — aur wahi "Discovered, not indexed" ka ilaaj hai.
            ⚖️ Neeche ka disclaimer HATANA MAT — legal mitigation hai. */}
        <BrandLogoGrid />

        {/* 7 — Brands we repair (internal links) */}
        <section className="bg-navy-50 py-14 md:py-16">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="font-display text-2xl font-extrabold text-navy-700 md:text-3xl">
                We Repair Every RO Brand
              </h2>
              <p className="mt-2 text-muted">
                Model-specific fault guides with transparent repair pricing for each brand.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {SERVICED_BRANDS.map((b) => (
                <Link
                  key={b.slug}
                  href={`/service-patna/brand/${b.slug}`}
                  className="rounded-2xl border border-navy-100 bg-white p-5 text-center transition hover:-translate-y-1 hover:border-aqua-400 hover:shadow-card"
                >
                  <p className="font-display font-bold text-navy-700">{b.name.split(' (')[0]}</p>
                  <p className="mt-1 text-xs text-aqua-600">Repair costs →</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 8 — Process */}
        <HowItWorks />

        {/* 9 — Social proof */}
        <Testimonials />

        {/* 10 — E-commerce (deliberately last) */}
        <ShopStrip />

        {/* 11 — Search-query answers.
            19 Sep 2026: Google Autocomplete ki chhe phrases poori site pe ZERO
            thi ("ro service patna near me", "ro repair patna", "ro service
            centre patna", "water purifier service patna"...). Wajah grammar —
            hum "RO Repair in Patna" likhte hain, log "ro repair patna" type
            karte hain. Ye block wo gap poore vaakya me bharta hai.
            Text: src/lib/seo/search-queries.ts */}
        {/* 11 Oct 2026 — "RO service center near me" cluster. Owner ne khud
            pakda ki ye query par site dikhti hi nahi thi; scan me nikla ki
            poori site par ye phrase 0 baar tha. Sirf JODA gaya hai. */}
        {/* 🔴 Homepage par ab SIRF ek near-me section hai (NearMeBlock).
            Pehle do the — NearMeBlock (4 H2) + NearMeLongTail home (3 H2)
            = 7 near-me heading ek hi page par, aur site bhar me "near me"
            784 baar, 128 page par. GSC kehta hai ye kaam nahi kar raha:
            homepage 1,389 impression par sirf 3 click (0.22% CTR), jabki
            /service-patna — jis par "near me" 0 baar hai — 15 click laata
            hai. Google ka title guidance bhi yahi kehta hai: ek hi phrase
            baar-baar dohraana result ko spammy banata hai.
            NearMeLongTail ki home variant ab render nahi hoti; area aur
            brand variant jaise the waise hain. */}
        <NearMeBlock areas={TOP_AREAS_FOR_NEARME} />

        <SearchAnswers />

        {/* 12 — FAQ */}
        <FaqAccordion faqs={FAQS} title="RO Service in Patna — Common Questions" />

        {/* 13 — Location + naksha. 18 Nov 2026 ko JODA gaya (kuch hataya nahi).
            Owner ne roservicecentrepatna.in par map dekha tha. Unka map poore
            Patna shehar ka hai (pin hi nahi) — isliye bekaar. Yahan HAMARI
            dukaan ka asli pin hai, lazy-load ke saath, sabse neeche — to
            pehli screen ki speed par koi asar nahi.
            Poori wajah + naap: src/components/home/LocalMapSection.tsx */}
        <LocalMapSection />

        {/* 14 — Business identity + policies. 28 Nov 2026 ko JODA gaya (kuch hataya nahi).
            Google Ads AW-610913435 "Unacceptable business practices" ke under reject
            hua. Reviewer landing page par business identity dhoondhta hai — homepage
            par email, malik ka naam, domain-se-business ka link aur policy ke link
            nahi the (sirf footer/About me the). Ab saaf-saaf yahan hain.
            Poori wajah + Google ka policy quote: src/components/home/BusinessPolicyBlock.tsx */}
        <BusinessPolicyBlock />
      </main>
    </>
  );
}
