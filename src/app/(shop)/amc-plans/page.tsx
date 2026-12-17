import type { Metadata } from 'next';
import Link from 'next/link';
import { CONTACT, SERVICE } from '@/lib/constants';
import { getGbpSettings } from '@/lib/settings';
import { breadcrumbSchema, faqSchema, localBusinessSchema, jsonLd } from '@/lib/seo/schema';
import FaqAccordion from '@/components/home/FaqAccordion';
import AmcPurchaseForm from '@/components/home/AmcPurchaseForm';
import { ogImage } from '@/lib/seo/og-image';
import { BRAND } from '@/lib/constants';
/* 13 Oct 2026 — 72-keyword gap scan me 50 KAHIN NAHI mile. Sabse bada gap
   Hinglish ("ro mistri", "ro wala"), time ("24 hour", "sunday"), aur shop
   ("ro shop near me"). Naye page nahi banaye — doorway/scaled-content policy.
   Naya block, purana kuch nahi badla. */
import ExtraKeywordBlock from '@/components/service/ExtraKeywordBlock';

export const revalidate = 86400;

export const metadata: Metadata = {
  /* 🔴 DE-OPTIMISED (deep audit) — /ro-amc-patna ke saath 50-50 ladai.
     Site crawl: /amc-plans ko 397 internal link, /ro-amc-patna ko 352 —
     dono ka title "RO AMC ... Patna ... ₹1,499". Dono ka intent ek.
     Faisla: /ro-amc-patna = padhne wala AMC page (2,088 shabd),
             /amc-plans   = sirf plan chunne/kharidne ka page (540 shabd).
     Isliye yahan se "RO AMC Patna" keyword hataya gaya hai. */
  title: 'AMC Plan Choose Karein — Patna',
  description:
    'RO Annual Maintenance Contract in Patna. Scheduled filter changes, priority service, discounted parts. Plans ₹1,499 to ₹4,499. Call 8969821440.',
  keywords: ['RO AMC Patna', 'water purifier AMC', 'RO annual maintenance Patna', 'RO service plan Patna'],
  alternates: { canonical: '/amc-plans' },
  /* 30 Sep 2026 — pehle yahan openGraph tha hi nahi, isliye Next.js root
     layout wala use karta tha jisme url = homepage aur koi image nahi thi.
     WhatsApp pe link bhejne par galat URL aur khaali card dikhta tha. */
  openGraph: {
    title: 'AMC Plan Choose Karein — Patna | Aqua Perl',
    description: 'Annual Maintenance Contract for your RO purifier in Patna. Scheduled filter changes, priority service, discounted parts.',
    url: `${BRAND.url}/amc-plans`,
    type: 'website',
    images: ogImage(),
  },
};

const PLANS = [
  {
    key: 'BASIC',
    name: 'Basic',
    price: 1499,
    popular: false,
    visits: 2,
    features: [
      '2 scheduled service visits',
      'Sediment + carbon filter change',
      'Free TDS testing',
      'Priority booking',
      '10% off on extra parts',
    ],
    excludes: ['RO membrane', 'Pump / SMPS'],
  },
  {
    key: 'GOLD',
    name: 'Gold',
    price: 2799,
    popular: true,
    visits: 4,
    features: [
      '4 scheduled service visits',
      'All pre-filters included',
      'UV lamp replacement included',
      'Free TDS testing every visit',
      'Priority same-day response',
      '15% off on extra parts',
      'Zero visit charge all year',
    ],
    excludes: ['RO membrane'],
  },
  {
    key: 'PLATINUM',
    name: 'Platinum',
    price: 4499,
    popular: false,
    visits: 4,
    features: [
      '4 scheduled service visits',
      'All filters + RO membrane included',
      'UV lamp + pump coverage',
      'Unlimited breakdown visits',
      'Free TDS testing every visit',
      'Emergency 2-hour response',
      '20% off on any extra parts',
      'Zero visit charge all year',
    ],
    excludes: [],
  },
];

const FAQS = [
  {
    q: 'What is an RO AMC and do I need one?',
    a: `An Annual Maintenance Contract covers scheduled servicing of your water purifier for a full year. It makes sense if your area has high TDS — like Danapur or Saguna More where filters clog faster — because individual filter changes across a year usually cost more than the plan.`,
  },
  {
    q: 'Which areas of Patna do AMC plans cover?',
    a: 'All areas we service: Kankarbagh, Boring Road, Patliputra, Rajendra Nagar, Bailey Road, Danapur and surrounding localities. Same coverage as our regular service.',
  },
  {
    q: 'What if my machine breaks between scheduled visits?',
    a: `Gold and Platinum plans include zero visit charge for breakdown calls. On Basic you pay only the ₹${SERVICE.visitCharge} visit charge, and parts are discounted 10%.`,
  },
  {
    q: 'Does the AMC cover all brands?',
    a: 'Yes — Kent, Aquaguard, Livpure, Pureit, AO Smith, Blue Star, Havells and locally assembled units are all covered.',
  },
  {
    q: 'How do I pay for an AMC plan?',
    a: 'Pay after the first service visit — cash, UPI or card. No advance payment needed to start.',
  },
];

export default async function AmcPlansPage() {
  /* 18 Oct 2026 — Google rating/review count ab admin se (site_settings → gbp). */
  const gbp = await getGbpSettings();
  return (
    <>
      {/* 11 Oct 2026 — BreadcrumbList schema joda. Page par breadcrumb DIKH raha
          tha par schema me nahi tha, isliye Google ke SERP me URL ki jagah
          breadcrumb trail nahi aati thi. Baaki 141 page par ye pehle se hai. */}
      <script {...jsonLd([
        localBusinessSchema(undefined, gbp),
        breadcrumbSchema([
          { name: 'Home', url: BRAND.url },
          { name: 'AMC Plans', url: `${BRAND.url}/amc-plans` },
        ]),
        faqSchema(FAQS),
      ])} />

      <main className="bg-white">
        <nav aria-label="Breadcrumb" className="border-b border-navy-50 bg-navy-50/50">
          <ol className="container mx-auto flex gap-2 px-4 py-3 text-sm">
            <li><Link href="/" className="text-navy-600 hover:text-aqua-600">Home</Link></li>
            <li className="text-slate-300">/</li>
            <li className="font-medium text-muted">AMC Plans</li>
          </ol>
        </nav>

        <section className="bg-hero-deep py-14">
          <div className="container mx-auto px-4 text-center text-white">
            {/* GLUE-BUG GUARD (chhati baar — 19 Sep 2026)
                Pehle yahan "Plans" + "Patna" chipak kar "PlansPatna" ban raha
                tha, yaani is page ke H1 me "Patna" keyword tha hi nahi.
                Ye tab pakda gaya jab poore 133 pages ka sweep chalaya.
                {' '} JSX whitespace-trim me bhi zinda rehta hai. Mat hatao. */}
            {/* 🔴 H1 ab "plan chuno" wala — /ro-amc-patna ke H1
                ("RO AMC in Patna") se takraata nahi. {' '} MAT HATAO. */}
            <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
              Apna AMC Plan Chuniye{' '}
              <span className="mt-2 block text-aqua-300">From ₹1,499/year</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-navy-100">
              Scheduled servicing so your purifier never breaks down unexpectedly.
              Cheaper than paying for filter changes one by one.
            </p>
          </div>
        </section>

        <section className="py-14">
          <div className="container mx-auto px-4">
            <div className="grid gap-6 lg:grid-cols-3">
              {PLANS.map((p) => (
                <div
                  key={p.name}
                  className={`relative rounded-2xl border-2 p-6 ${
                    p.popular ? 'border-aqua-500 shadow-card-hover' : 'border-navy-100'
                  }`}
                >
                  {p.popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-cta-orange px-4 py-1 text-xs font-bold uppercase tracking-wide text-white">
                      Most Popular
                    </span>
                  )}

                  <h2 className="font-display text-xl font-bold text-navy-700">{p.name}</h2>
                  <p className="mt-2">
                    <span className="font-display text-3xl font-extrabold text-navy-700">
                      ₹{p.price.toLocaleString('en-IN')}
                    </span>
                    <span className="text-sm text-muted"> / year</span>
                  </p>
                  <p className="mt-1 text-sm text-muted">{p.visits} scheduled visits</p>

                  <ul className="mt-5 space-y-2.5">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2 text-sm text-navy-600">
                        <span className="text-cta-green">✓</span> {f}
                      </li>
                    ))}
                    {p.excludes.map((f) => (
                      <li key={f} className="flex gap-2 text-sm text-slate-400">
                        <span>✕</span> {f} not included
                      </li>
                    ))}
                  </ul>

                  <AmcPurchaseForm
                    planKey={p.key}
                    planName={`${p.name} AMC`}
                    price={p.price}
                    visits={p.visits}
                    popular={p.popular}
                  />
                </div>
              ))}
            </div>

            <div className="mt-10 rounded-2xl bg-navy-50 p-6 text-center">
              <p className="font-bold text-navy-700">Not sure which plan fits your machine?</p>
              <p className="mt-1 text-sm text-muted">
                Tell us your brand, model and area — we&apos;ll recommend the right one.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <a href={CONTACT.primaryTel} className="rounded-xl bg-cta-green px-6 py-3 font-bold text-white hover:bg-cta-greenDark">
                  📞 {CONTACT.primaryPhone}
                </a>
                <a
                  href={CONTACT.whatsappLink('Hi, which AMC plan is right for my RO?')}
                  target="_blank" rel="noopener noreferrer"
                  className="rounded-xl border border-navy-200 bg-white px-6 py-3 font-bold text-navy-700 hover:bg-navy-50"
                >
                  💬 WhatsApp
                </a>
              </div>
            </div>
          </div>
        </section>

        <FaqAccordion faqs={FAQS} title="AMC Plans — Questions" />
        <ExtraKeywordBlock variant="amc" />

      </main>
    </>
  );
}
