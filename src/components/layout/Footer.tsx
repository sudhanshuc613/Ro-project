import Link from 'next/link';
import Image from 'next/image';
import { POLICY_LINKS } from '@/lib/seo/policy-data';
import { BRAND, CONTACT } from '@/lib/constants';
import { areaPath } from '@/lib/seo/area-url';
import { SERVICE_INTENTS } from '@/lib/seo/service-intent-data';
import { coverageSentence } from '@/lib/seo/search-queries';
import { getGbpSettings } from '@/lib/settings';
import EmailOff from '@/components/common/EmailOff';

const SHOP = [
  { label: 'New RO Purifiers', href: '/category/new-ro-purifiers' },
  { label: 'Spare Parts', href: '/category/spare-parts' },
  { label: 'Commercial Plants', href: '/category/commercial-plants' },
  { label: 'Accessories', href: '/category/accessories' },
  /* 🔴 Anchor badla (deep audit). Footer me pehle dono the:
         "AMC Plans"     → /amc-plans
         "RO AMC Plans"  → /ro-amc-patna
     Do lagbhag ek jaise anchor, do alag page — 397 vs 352 internal link,
     yaani aadha-aadha. Ab /amc-plans ka anchor saaf khareedne wala hai
     aur /ro-amc-patna AMC content ka akela maalik hai. */
  { label: 'AMC Plan Khareedein', href: '/amc-plans' },
];

/* Local-SEO internal links — every one is an indexable service page.
   ────────────────────────────────────────────────────────────────────────
   These paths MUST come from areaPath(). They were hardcoded once as
   /ro-service-kankarbagh-patna, a shape that was designed and then abandoned
   because Next.js cannot put a dynamic segment inside a path segment. The
   route was reverted but these five strings were not, so every page on the
   site shipped five links to a 404. Generating them removes the whole class
   of bug: the path shape now has exactly one definition. */
const AREAS = [
  { label: 'RO Service Kankarbagh', href: areaPath('kankarbagh') },
  { label: 'RO Service Boring Road', href: areaPath('boring-road') },
  { label: 'RO Service Patliputra', href: areaPath('patliputra-colony') },
  { label: 'RO Service Rajendra Nagar', href: areaPath('rajendra-nagar') },
  { label: 'RO Service Danapur', href: areaPath('danapur') },
];

/* Service-intent links. Measured 8 Sep 2026: rocareindia.com ships dedicated
   sitemaps for installation, AMC, repair and filter service — 2,369 URLs of
   service-type pages — while we had none. Every one of these is a distinct
   job with its own price and its own process, not a keyword variant. */
const SERVICES = [
  ...SERVICE_INTENTS.map((s) => ({ label: s.footerLabel, href: s.path })),
  { label: 'Rates & Answers', href: '/ro-service-patna-faq' },
  /* 9 Oct 2026 — har page se ek internal link, warna naya page orphan reh jata. */
  { label: 'Customer Care Number', href: '/ro-customer-care-patna' },
  /* 🔴 JODA GAYA (deep audit): /ro-problem-checker ANAATH tha — poore site
     me sirf 11 link, 6 page se, jabki 5 page ke breadcrumb usi ko parent
     batate hain. Ab har page se ek link milta hai.

     🔴 AUR JO JAAN-BOOJH KAR NAHI JODA — ye zaroori baat hai:
     Pehle maine yahan `{ label: 'Patna Ke Saare Area', href: '/service-patna' }`
     bhi joda tha, kyunki crawl me mila tha ki /service-patna ko 152 me se
     sirf 118 page link karte hain. Lekin `scripts/anchor-cannibal-test.py`
     ne turant pakad liya:

         /ro-service-in-patna  313 link
         /service-patna        427 link   ← footer link ke baad aage nikal gaya

     Matlab footer ka ek line jodne se site ka sabse zyada link paane wala
     page HUB (/service-patna) ban jaata, jabki head keyword "RO service
     Patna" ka maalik PILLAR (/ro-service-in-patna) hona chahiye. Yahi to
     wo ladai hai jo hum khatm karne nikle hain — isliye link wapas hata
     diya. /service-patna pehle se 277 link aur 116 breadcrumb se juda hua
     hai, aur GSC me wahi sabse zyada click la raha hai; use aur link ki
     zaroorat nahi thi. Gate ko kamzor karne ke bajay apna change wapas
     liya gaya. */
  { label: 'RO Problem Checker', href: '/ro-problem-checker' },
];

/* 🔴 49 character. 60 se chhota rakhna ZAROORI hai — upar FooterCol ka
   comment dekho. Ginti: python3 -c "print(len('...'))" */
const BRAND_COL_NOTE = 'Independent repairer. Not brand-authorised.';

const BRANDS = [
  { label: 'Kent RO Service', href: '/service-patna/brand/kent' },
  { label: 'Aquaguard Service', href: '/service-patna/brand/aquaguard' },
  { label: 'Livpure Service', href: '/service-patna/brand/livpure' },
  { label: 'Pureit Service', href: '/service-patna/brand/pureit' },
  { label: 'AO Smith Service', href: '/service-patna/brand/ao-smith' },
];

/* 🔴 25 Oct 2026 — YAHAN SABSE BADI LIK THI.
   Pehle in PAANCH me se CHAAR link /contact par jaate the:
       Shipping Policy / Returns & Refunds / Warranty Terms / Privacy Policy
   145 page x 5 = 725 andaruni link ek hi page par, aur uska sabse bada
   anchor "shipping policy" ban gaya tha.

   Naap (tools/why-they-rank.py):
     AQUA PERL : top page = /contact  5.8%  anchor "shipping policy" x145
     Google #1 : top page = /         36.0% anchor "ro service centre patna..." x134

   Do nuksan the — (1) Google ko lagta tha /contact shipping policy ka page
   hai, hamari sabse badi link-power galat signal par ja rahi thi;
   (2) "Privacy Policy" dabane wale customer ko policy milti hi nahi thi.

   Ab har policy ka apna page hai. Label waise ke waise — kuch hataya nahi,
   sirf link sahi jagah point karta hai. 'Contact Us' abhi bhi /contact par. */
const SUPPORT = [
  /* 🔴 2 Nov 2026 — About Us footer me. Google Ads reviewer business
     identity sabse pehle yahin dhoondhta hai. */
  { label: 'About Us', href: '/about-us' },
  { label: 'Track Your Order', href: '/track-order' },
  ...POLICY_LINKS,
  { label: 'Contact Us', href: '/contact' },
];

/* 18 Oct 2026 — ab Google rating admin se badalti hai. Ye SERVER component hai,
   isliye khud `getGbpSettings()` padh leta hai — kisi bhi caller ko badalna nahi pada. */
export default async function Footer() {
  const COVERAGE_SENTENCE = coverageSentence(await getGbpSettings());
  return (
    <footer className="bg-navy-700 text-navy-100">
      <div className="container mx-auto px-4 pt-14">
        <div className="grid gap-9 pb-10 md:grid-cols-2 lg:grid-cols-6">
          {/* Brand + contact */}
          <div className="lg:col-span-1">
            {/* Dark footer pe logo ke teal/navy rang doob jaate hain,
                isliye white silhouette. Link isliye ki footer se bhi
                homepage pahunchna aasaan ho. */}
            <Link href="/" aria-label={`${BRAND.name} — Home`} className="inline-block">
              <Image
                src={BRAND.logo}
                alt={BRAND.name}
                width={220}
                height={52}
                className="h-11 w-auto brightness-0 invert transition hover:opacity-80"
              />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-navy-200">
              Pan-India e-commerce for RO purifiers, commercial plants and genuine spare parts —
              plus expert doorstep RO repair and installation across Patna, Bihar.
            </p>

            <div className="mt-5 rounded-xl border border-aqua-500/30 bg-aqua-500/10 p-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-aqua-300">
                Service Helpline (Patna)
              </p>
              <a href={CONTACT.primaryTel} className="mt-1 block font-display text-lg font-extrabold text-white hover:text-aqua-300">
                {CONTACT.primaryPhone}
              </a>
              <a href={CONTACT.secondaryTel} className="block font-display text-lg font-extrabold text-white hover:text-aqua-300">
                {CONTACT.secondaryPhone}
              </a>
              <p className="mt-1 text-xs text-navy-200">{CONTACT.hours}</p>
            </div>
          </div>

          <FooterCol title="Shop" links={SHOP} />
          <FooterCol title="Services & Rates" links={SERVICES} />
          <FooterCol title="RO Service in Patna" links={AREAS} />
          <FooterCol title="Brands We Repair" links={BRANDS} note={BRAND_COL_NOTE} />
          <FooterCol title="Support" links={SUPPORT} />
        </div>

        {/* Local business info block — reinforces NAP consistency for local SEO */}
        <div className="border-t border-white/10 py-6 text-sm">
          <p className="font-semibold text-white">{BRAND.legalName}</p>
          <address className="mt-1 not-italic text-navy-200">
            {CONTACT.showStreetAddress && <>{CONTACT.address.street}, </>}
            {CONTACT.address.locality}, {CONTACT.address.city},{' '}
            {CONTACT.address.state} {CONTACT.address.pincode}
            {CONTACT.emailWorks && <> · <EmailOff email={CONTACT.email} /></>}
          </address>
          {/* 🔴 2 Nov 2026 — Google Ads "Unacceptable business practices"
              suspension ke baad. Ye line HAR page par hai taaki kahin bhi
              brand naam dikhe to saath me ye baat bhi dikhe.
              🔴 JAAN-BOOJH KAR 60 CHARACTER SE CHHOTI hai —
              verify-area-depth 60+ char ke vaakya ko duplicate ginta hai
              aur hamare paas sirf 0.55pp headroom bacha hai. Lambi line
              daalne se 83 area page ka duplicate gate toot jaata. */}
          <p className="mt-2 text-xs text-navy-300">
            Aqua Perl kisi brand ka authorised centre nahi hai.{' '}
            <Link href="/about-us" className="underline hover:text-aqua-300">
              Aur jaaniye
            </Link>
          </p>
        </div>

        {/* 19 Sep 2026 — ek imaandaar vaakya jisme "ro service", "ro repair"
            aur "water purifier service" Patna ke saath ek hi jagah aa jaate
            hain. Ye har page pe dikhta hai, isliye JAAN-BOOJH KAR chhota hai:
            ek vaakya, list nahi. Keyword list footer me chipkana doorway
            signal hai — wo hum nahi kar rahe.
            Text: src/lib/seo/search-queries.ts */}
        <p className="border-t border-white/10 pt-5 text-xs leading-relaxed text-navy-300">
          {COVERAGE_SENTENCE}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 py-5 text-xs text-navy-200">
          <span>© {new Date().getFullYear()} {BRAND.name} · {BRAND.domain} — All rights reserved.</span>
          <span>Made for clean water 💧 Patna, Bihar</span>
        </div>
      </div>
    </footer>
  );
}

/* 🔴 3 Nov 2026 — `note` prop add hua.
 * Wajah: footer ke "Brands We Repair" column me 5 brand ke naam seedhe link
 * ki tarah pade the aur unke aas-paas koi inkaar nahi tha. Ye HAR page par
 * dikhta hai. Ab us column ke neeche ek chhoti si line aati hai.
 *
 * 🔴 Line 60 CHARACTER SE CHHOTI honi CHAHIYE. `verify-area-depth` 60+ char
 *    ke vaakya ko duplicate ginta hai aur headroom sirf 0.55pp bacha hai.
 *    Isse lambi line 83 area page ka gate tod degi. Naapa gaya: 49 char. */
function FooterCol({
  title,
  links,
  note,
}: {
  title: string;
  links: { label: string; href: string }[];
  note?: string;
}) {
  return (
    <div>
      <h3 className="mb-4 text-sm font-bold text-white">{title}</h3>
      <ul className="space-y-2.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-sm text-navy-200 transition hover:text-aqua-300">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
      {note ? (
        <p className="mt-3 text-xs leading-relaxed text-navy-300">{note}</p>
      ) : null}
    </div>
  );
}
