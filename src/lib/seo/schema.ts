/**
 * JSON-LD structured data builders — the engine behind Aqua Perl's DUAL SEO.
 *
 *  GLOBAL e-commerce  → Product + Offer + AggregateRating + BreadcrumbList
 *  LOCAL Patna service → LocalBusiness/HVACBusiness + Service + GeoCircle + FAQPage
 *
 * Rendered via <script type="application/ld+json"> in each page's Server Component.
 */
import { BRAND, CONTACT, SERVICE, SOCIAL } from '@/lib/constants';
import { GBP_FALLBACK, type GbpValues } from '@/lib/seo/gbp-overrides';

type Json = Record<string, unknown>;

/* ── ORGANIZATION (root layout, every page) ───────────────────────────────── */
export function organizationSchema(): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${BRAND.url}/#organization`,
    name: BRAND.name,
    legalName: BRAND.legalName,
    url: BRAND.url,
    /* 28 Sep 2026 — entity properties. 2026 ki local-schema guidance ye kehti
       hai ki AI answer engines (Gemini, ChatGPT Search, Perplexity) in fields
       se business ko "samajhte" hain — sirf rank ke liye nahi, cite hone ke
       liye. Har value asli hai: 2019 se kaam, Hindi+English dono bolte hain. */
    foundingDate: '2019',
    knowsLanguage: ['hi', 'en'],
    slogan: `RO service in Patna — ₹${SERVICE.visitCharge} visit, ${SERVICE.warrantyDays}-day warranty`,
    areaServed: { '@type': 'City', name: 'Patna' },
    logo: { '@type': 'ImageObject', url: `${BRAND.url}${BRAND.logo}`, width: 512, height: 512 },
    description:
      'Aqua Perl sells RO water purifiers, commercial RO plants and genuine spare parts across India, and provides expert RO repair & installation service in Patna, Bihar.',
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: `+91${CONTACT.primaryPhone}`,
        contactType: 'customer service',
        areaServed: 'IN',
        availableLanguage: ['en', 'hi'],
      },
      {
        '@type': 'ContactPoint',
        telephone: `+91${CONTACT.secondaryPhone}`,
        contactType: 'technical support',
        areaServed: 'IN',
        availableLanguage: ['en', 'hi'],
      },
    ],
    // sameAs sirf tab bharna jab profile SACH MEIN maujood ho. Dead link
    // dena trust todta hai — Google follow karta hai aur 404 milta hai.
    // Facebook/Instagram page ban jaaye to yahan URL daal dena.
    ...(SOCIAL.length ? { sameAs: SOCIAL } : {}),
  };
}

/* ── LOCAL BUSINESS (homepage + every Patna service page) ─────────────────── */
export function localBusinessSchema(
  area?: {
    name: string; pincodes: string[]; lat?: number; lng?: number;
    /** Canonical path of the page carrying this markup, e.g. areaPath(slug). */
    path?: string;
  },
  /* 18 Oct 2026 — rating ab admin se badalti hai (site_settings → `gbp`).
     Page `await getGbpSettings()` karke yahan bhejta hai. Na bheje to
     constants.ts ka number chalta hai, yani purana vyavhaar bilkul waisa hi. */
  gbp: GbpValues = GBP_FALLBACK,
): Json {
  /* 🔴 ENTITY CONSOLIDATION — GSC evidence se (deep audit).
     ══════════════════════════════════════════════════════════════════════
     Pehle har area page apna alag @id banata tha:
         #localbusiness-kankarbagh, #localbusiness-boring-road, ...
     152 page ka live crawl karne par mila:
         85 alag LocalBusiness @id
         ~84 alag business NAAM ("Aqua Perl — RO Service in Kankarbagh, Patna")
         sabka rating ek hi: 5.0 / 68   (127 page par)
     Google @id se nodes ko ek entity me merge karta hai. 85 alag @id =
     Google ki nazar me ek hi pate aur ek hi phone par 85 alag business,
     sabke 68 review. Isse entity resolution tootti hai aur "Patna RO
     service" par kaun sa URL dikhe ye har crawl par badalta hai — wahi
     rotation jo owner roz dekh raha tha.
     Google ka apna niyam: ek business = ek entity = ek @id. Area ke liye
     alag "business" nahi banta; area `areaServed` se batate hain (neeche
     GeoCircle pehle se maujood hai).
     Isliye ab @id, name aur url HAMESHA ek hi hain. `area` param sirf
     backward-compatibility ke liye signature me hai — identity fields me
     uska koi asar nahi.
     🔴 name wahi string hai jo GBP me hai (constants.ts → BRAND.name +
        " RO Service Patna"). NAP consistency ke liye ek hi string. */
  void area;
  return {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'HVACBusiness'],
    '@id': `${BRAND.url}/#localbusiness`,
    name: `${BRAND.name} RO Service Patna`,
    image: `${BRAND.url}/banners/service-tech.png`,
    /* Must be a URL that actually resolves. This previously built
       /ro-service-{name}-patna by hand — a route shape that was abandoned
       during the Sep 2026 URL migration — so LocalBusiness.url pointed at a
       404 on all 55 area pages. Now it takes the caller's real path. */
    /* 🔴 Ek entity = ek canonical url. Pehle ye area ke path par ya
       /service-patna par jaata tha — yaani homepage ka apna LocalBusiness
       bhi keh raha tha "is business ka page /service-patna hai". Ab seedha
       domain root, jo har page par ek jaisa hai. */
    url: BRAND.url,
    telephone: `+91${CONTACT.primaryPhone}`,
    priceRange: '₹₹',
    currenciesAccepted: 'INR',
    paymentAccepted: 'Cash, UPI, Card, Net Banking',
    /* 28 Sep 2026 — LocalBusiness par bhi wahi entity fields jo Organization
       par hain. Dono nodes ek hi business hain, isliye dono ka description
       ek jaisa hona chahiye — warna AI engines ko do alag tasveer milti hai.
       `sameAs` tabhi nikalta hai jab SOCIAL array me asli profile ho; abhi
       khali hai, isliye field render hi nahi hoti (jhoota link nahi jaata). */
    foundingDate: '2019',
    knowsLanguage: ['hi', 'en'],
    ...(SOCIAL.length ? { sameAs: SOCIAL } : {}),
    // Service Area Business: Google Business Profile pe address chhupa hai,
    // isliye schema mein bhi streetAddress nahi bhejte. GBP aur website ka
    // address alag hona local ranking ka seedha nuksan hai.
    address: {
      '@type': 'PostalAddress',
      ...(CONTACT.showStreetAddress ? { streetAddress: CONTACT.address.street } : {}),
      /* 🔴 Ek business = ek pata. Pehle area page par addressLocality
         "Kankarbagh" aur geo bhi area ka hota tha — yaani ek hi @id wali
         entity ke 83 alag pate aur 83 alag coordinates. Ab sabka ek hi
         asli pata (Buddha Colony) aur ek hi geo. Area coverage neeche
         `areaServed` GeoCircle se batayi jaati hai, jo sahi tareeka hai. */
      addressLocality: CONTACT.address.locality,
      addressRegion: CONTACT.address.state,
      postalCode: CONTACT.address.pincode,
      addressCountry: 'IN',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: CONTACT.geo.lat,
      longitude: CONTACT.geo.lng,
    },
    areaServed: {
      '@type': 'GeoCircle',
      geoMidpoint: { '@type': 'GeoCoordinates', latitude: CONTACT.geo.lat, longitude: CONTACT.geo.lng },
      geoRadius: '25000', // 25 km — Patna metro
    },
    openingHoursSpecification: [{
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],
      opens: '08:00', closes: '21:00',
    }],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'RO Services in Patna',
      itemListElement: [
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'RO Repair Service' },
          price: SERVICE.visitCharge, priceCurrency: 'INR',
          description: `Visit charge only ₹${SERVICE.visitCharge} in Patna` },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'RO Installation' }, priceCurrency: 'INR' },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Filter & Membrane Replacement' }, priceCurrency: 'INR' },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Annual Maintenance Contract (AMC)' }, priceCurrency: 'INR' },
      ],
    },
    // ⚠️ Ye Google Business Profile ke ASLI numbers hain.
    // Inflate kiya to "spammy structured markup" ka manual action lag sakta hai
    // aur saare rich results band ho jaate hain.
    // 18 Oct 2026 — ab GBP pe count badle to /admin/settings → "Google Rating &
    // Reviews" se badlo. Deploy ki zaroorat nahi. constants.ts sirf fallback hai.
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: gbp.ratingText,
      reviewCount: String(gbp.reviewCount),
      bestRating: '5',
    },
  };
}

/* ── PRODUCT (PDP — global e-commerce SEO) ────────────────────────────────── */
export function productSchema(p: {
  name: string; slug: string; sku: string; description: string; brand?: string;
  images: string[]; price: number; mrp: number; inStock: boolean;
  ratingAvg?: number; ratingCount?: number; warrantyMonths?: number;
  /** GTIN/EAN barcode when the admin has entered one — Google's own data shows
   *  products with a correct GTIN earn ~20% more clicks in Shopping. */
  gtin?: string;
  /** Full Google product-taxonomy path improves Shopping classification. */
  category?: string;
}): Json {
  const gtinKey = p.gtin
    ? { [`gtin${p.gtin.length === 8 || p.gtin.length === 12 || p.gtin.length === 13 || p.gtin.length === 14 ? p.gtin.length : ''}`]: p.gtin }
    : {};
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${BRAND.url}/products/${p.slug}/#product`,
    name: p.name,
    sku: p.sku,
    mpn: p.sku,
    ...gtinKey,
    ...(p.category ? { category: p.category } : {}),
    description: p.description,
    image: p.images.map((i) => (i.startsWith('http') ? i : `${BRAND.url}${i}`)),
    brand: { '@type': 'Brand', name: p.brand ?? BRAND.name },
    offers: {
      '@type': 'Offer',
      url: `${BRAND.url}/products/${p.slug}`,
      priceCurrency: 'INR',
      price: p.price.toFixed(2),
      priceValidUntil: new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10),
      availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', '@id': `${BRAND.url}/#organization`, name: BRAND.name },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: { '@type': 'MonetaryAmount', value: '0', currency: 'INR' },
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
          transitTime: { '@type': 'QuantitativeValue', minValue: 2, maxValue: 7, unitCode: 'DAY' },
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'IN',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 7,
        returnMethod: 'https://schema.org/ReturnByMail',
        returnFees: 'https://schema.org/FreeReturn',
      },
    },
    ...(p.ratingCount && p.ratingCount > 0
      ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.ratingAvg, reviewCount: p.ratingCount, bestRating: '5' } }
      : {}),
    ...(p.warrantyMonths
      ? { warranty: { '@type': 'WarrantyPromise', durationOfWarranty: { '@type': 'QuantitativeValue', value: p.warrantyMonths, unitCode: 'MON' } } }
      : {}),
  };
}

/* ── ITEM LIST (category & listing pages) ─────────────────────────────────── */
/**
 * ItemList tells Google that a page is a curated set of products rather than
 * one long article. It is on Microsoft's own AEO/GEO schema shortlist
 * (LocalBusiness, Product, AggregateRating, Review, Brand, ItemList, FAQ)
 * because AI answer engines lean on it to enumerate options.
 *
 * Category and listing pages on this site previously shipped only a
 * BreadcrumbList, so nothing told a crawler what was actually being sold.
 */
export function itemListSchema(
  items: { name: string; url: string; image?: string; price?: number; inStock?: boolean }[],
  listName: string,
): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: listName,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Product',
        name: it.name,
        url: it.url.startsWith('http') ? it.url : `${BRAND.url}${it.url}`,
        ...(it.image
          ? { image: it.image.startsWith('http') ? it.image : `${BRAND.url}${it.image}` }
          : {}),
        ...(it.price
          ? {
              offers: {
                '@type': 'Offer',
                priceCurrency: 'INR',
                price: it.price.toFixed(2),
                availability: it.inStock === false
                  ? 'https://schema.org/OutOfStock'
                  : 'https://schema.org/InStock',
              },
            }
          : {}),
      },
    })),
  };
}

/**
 * ItemList of SERVICES rather than products.
 *
 * itemListSchema() above emits `@type: Product` for each entry, which is
 * correct for a catalogue page and wrong for a list of jobs — a Product with
 * no price, no availability and no SKU is a weaker signal than a Service with
 * a provider and an area served. Google's structured-data guidance treats the
 * two as distinct, so the service hub uses this one.
 */
export function serviceListSchema(
  items: { name: string; url: string; description?: string; priceFrom?: number }[],
  listName: string,
): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: listName,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Service',
        name: it.name,
        url: it.url.startsWith('http') ? it.url : `${BRAND.url}${it.url}`,
        ...(it.description ? { description: it.description } : {}),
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
          url: BRAND.url,
          telephone: `+91${CONTACT.primaryPhone}`,
        },
        areaServed: { '@type': 'City', name: 'Patna' },
        ...(it.priceFrom
          ? {
              offers: {
                '@type': 'Offer',
                priceCurrency: 'INR',
                price: String(it.priceFrom),
                availability: 'https://schema.org/InStock',
              },
            }
          : {}),
      },
    })),
  };
}

/* ── BREADCRUMBS ──────────────────────────────────────────────────────────── */
export function breadcrumbSchema(items: { name: string; url: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem', position: i + 1, name: it.name,
      item: it.url.startsWith('http') ? it.url : `${BRAND.url}${it.url}`,
    })),
  };
}

/* ── FAQ (rich snippet — huge CTR win for "RO service in Patna") ──────────── */
export function faqSchema(faqs: { q: string; a: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question', name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

/* ── WEBSITE + SITELINKS SEARCHBOX ────────────────────────────────────────── */
export function websiteSchema(): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${BRAND.url}/#website`,
    url: BRAND.url,
    name: BRAND.name,
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${BRAND.url}/search?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}

/**
 * Helper for embedding in JSX: <script {...jsonLd(schema)} />
 *
 * 🔴 SECURITY — 9 Oct 2026, security audit me mila.
 * ─────────────────────────────────────────────────
 * Pehle ye seedha `JSON.stringify(data)` daalta tha. Dikkat ye thi ki schema
 * ke andar DB se aaya hua text bhi jaata hai — product ka naam, admin ka
 * likha meta title/description, review text. Agar us text me kabhi
 * `</script>` aa gaya (galti se ya jaan boojh kar), to browser wahin script
 * tag band kar deta aur uske baad ka sab HTML ban jaata — yani stored XSS.
 *
 * Fix: `<` ko `\u003c` me badal dete hain. Ye JSON ka bilkul valid escape hai,
 * har parser isko waapas `<` hi padhta hai, aur Google ka structured-data
 * parser bhi. Matlab schema ka matlab RATTI BHAR nahi badalta, bas script tag
 * tootna band ho jaata hai. Yahi tarika React aur Next khud use karte hain.
 */
export const jsonLd = (data: Json | Json[]) => ({
  type: 'application/ld+json',
  dangerouslySetInnerHTML: { __html: JSON.stringify(data).replace(/</g, '\\u003c') },
});

/* ── REVIEW SCHEMA ────────────────────────────────────────────────────────
   Microsoft's published AEO/GEO framework lists Review and AggregateRating
   among the schema types AI engines read when deciding which local business
   to name. We already ship AggregateRating; individual Review objects were
   missing, so the testimonials on the homepage were invisible to machines.

   SOCi's 2026 Local Visibility Index found ChatGPT recommends only 1.2% of
   local businesses and Perplexity 7.4%, against 35.9% for Google's local
   3-pack — the gap is largely explained by data the engines cannot read.

   ⚠️ Only ever pass REAL reviews here. Fabricated review markup is a
   structured-data violation and costs every rich result on the domain.
   ────────────────────────────────────────────────────────────────────── */
export function reviewSchema(
  reviews: readonly { body: string; name: string; place: string; stars: number }[],
  gbp: GbpValues = GBP_FALLBACK,
): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    /* 🔴 28 Sep 2026 — ENTITY FRAGMENTATION FIX.
       Pehle yahan `@id: ${BRAND.url}/#reviews` tha — yaani homepage par DO
       alag LocalBusiness entity ban rahi thi:
           #localbusiness  (main, hasOfferCatalog + geo ke saath)
           #reviews        (sirf reviews ke saath)
       Google JSON-LD nodes ko @id se merge karta hai. Do alag @id = do alag
       business. Isse entity signal bat jaata hai — ek node ke paas geo aur
       offers, doosre ke paas reviews, kisi ke paas poori tasveer nahi.
       Ab wahi @id use hota hai, isliye dono node EK entity me merge ho jaate
       hain aur reviews main business par lagti hain. */
    '@id': `${BRAND.url}/#localbusiness`,

    /* 🔴 16 Oct 2026 — @id SHARE KARNE KA DOOSRA HISSA (naya detector ne pakda).
       ──────────────────────────────────────────────────────────────────────
       28 Sep ko @id to ek kar diya gaya tha (upar wali wajah bilkul sahi hai),
       par is node me `name`, `image`, `telephone`, `address` BHI bheje ja rahe
       the — aur wo main `localBusinessSchema()` node se MEL NAHI khate the:

         main node  : name "Aqua Perl RO Service Patna" · image /banners/service-tech.png
         ye node    : name "Aqua Perl"                  · image /brand/logo.png

       JSON-LD me ek hi @id ke do node MERGE hote hain. Jab ek hi property ke
       do alag value aate hain to wo multi-value ban jaati hai — yaani Google ke
       paas business ka naam DO ho jaata hai aur image bhi DO. Local SEO me naam
       (NAP) ka ek hona seedha ranking factor hai; do naam = kamzor entity signal.

       Ab ye node sirf WAHI properties bhejta hai jo main node me nahi hain. */

    /* 🔴🔴 19 Oct 2026 — DO ASLI GALTI, DONO MERI. Owner ko GSC me dikhi.
       ══════════════════════════════════════════════════════════════════════

       GALTI 1 — "Review has multiple aggregate ratings"  (critical)
       ─────────────────────────────────────────────────────────────
       16 Oct ko maine is node se name/image/telephone/address hata diye the,
       par `aggregateRating` DONO node me CHHOD DIYA:

           node A  localBusinessSchema()  @id #localbusiness  → aggregateRating
           node B  reviewSchema()         @id #localbusiness  → aggregateRating

       Google ek hi @id ke node MERGE karta hai. Merge ke baad us ek entity par
       DO aggregateRating ho jaate hain → Google saaf mana karta hai, aur
       Search Console ne 5 items par yahi critical error diya.

       Aur maine isi ko "verify" bhi kar liya tha — kyunki test
       `verify-titles-and-schema.sh` likhta tha ki reviewCount EXACTLY 2 baar
       aana chahiye. Wo test khud hi bug ko sahi maan raha tha. Ab 1 hai.

       FIX: `aggregateRating` sirf `localBusinessSchema()` me rahega
       (wahan geo/address/offers ke saath poori entity banti hai).
       Yahan sirf `review` array jaata hai. Rating gayab nahi hui —
       merge ke baad bhi wahi ek rating us entity par lagti hai.

       GALTI 2 — nested review me `itemReviewed`  (non-critical)
       ─────────────────────────────────────────────────────────
       Google ka apna doc:
         "if the review is nested into another schema.org type using the
          review property, OMIT the itemReviewed property (we assume the
          parent item is the reviewed item)."
       Hamare teeno review me `itemReviewed` pada tha, isliye GSC bola:
         "A nested '<parent_node>' object can't contain the 'itemReviewed'
          field. Remove 'itemReviewed' to avoid directional conflict."
       FIX: hata diya. Review already `review:` property se is LocalBusiness
       ke andar nested hai, to kiska review hai ye apne aap saaf hai.

       🔴 NIYAM: ek @id par `aggregateRating` SIRF EK NODE me. Aur `review`
       jab kisi parent ke andar nested ho to usme `itemReviewed` kabhi nahi.
       Permanent test: scripts/jsonld-parents.py (dono ab pakde jaate hain). */

    review: reviews.map((r) => ({
      '@type': 'Review',
      reviewRating: { '@type': 'Rating', ratingValue: String(r.stars), bestRating: '5' },
      author: { '@type': 'Person', name: r.name },
      reviewBody: r.body,
    })),
  };
}

/* ── ARTICLE + AUTHOR (E-E-A-T) ───────────────────────────────────────────── */
/**
 * Article schema with a named Person author.
 *
 * Why this matters, measured 3 Sep 2026: the competitor ranking #1 for
 * "ro repair patna" ships both Article and Person schema. We shipped neither.
 *
 * Person schema is the machine-readable form of "a real, named expert with
 * stated credentials wrote this". Google weights that heavily under E-E-A-T,
 * and drinking water is a YMYL topic — it affects health — where the bar for
 * demonstrated expertise is at its highest.
 *
 * `knowsAbout` and `hasCredential` are the properties that carry the actual
 * expertise claim; an author byline without them is just a name.
 */
export function articleSchema(a: {
  title: string;
  description: string;
  slug: string;
  published: string;
  updated: string;
  author: { name: string; slug: string; role: string; bio: string; credentials: string[] };
  keywords?: string[];
}): Json {
  const url = `${BRAND.url}/blog/${a.slug}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${url}/#article`,
    headline: a.title,
    description: a.description,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    datePublished: a.published,
    dateModified: a.updated,
    inLanguage: 'en-IN',
    ...(a.keywords?.length ? { keywords: a.keywords.join(', ') } : {}),
    author: {
      '@type': 'Person',
      '@id': `${BRAND.url}/about/${a.author.slug}/#person`,
      name: a.author.name,
      jobTitle: a.author.role,
      description: a.author.bio,
      url: `${BRAND.url}/about/${a.author.slug}`,
      /* 🔴 wahi ek @id — alag Organization node nahi banta */
      worksFor: { '@type': 'Organization', '@id': `${BRAND.url}/#organization`, name: BRAND.name, url: BRAND.url },
      knowsAbout: [
        'RO water purifier repair',
        'Reverse osmosis membrane replacement',
        'Water TDS measurement',
        'Commercial RO plant installation',
        'Water quality in Patna, Bihar',
      ],
      hasCredential: a.author.credentials.map((c) => ({
        '@type': 'EducationalOccupationalCredential',
        credentialCategory: 'Professional experience',
        name: c,
      })),
    },
    publisher: {
      '@type': 'Organization',
      /* 🔴 wahi ek @id aur wahi ek naam — alag publisher entity nahi banta */
      '@id': `${BRAND.url}/#organization`,
      name: BRAND.name,
      url: BRAND.url,
      logo: { '@type': 'ImageObject', url: `${BRAND.url}${BRAND.logoPng}` },
    },
    image: [`${BRAND.url}${BRAND.ogImage}`],
  };
}

/** Standalone Person schema for the author page. */
export function personSchema(a: {
  name: string; slug: string; role: string; bio: string;
  credentials: string[]; yearsExperience: number;
}): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${BRAND.url}/about/${a.slug}/#person`,
    name: a.name,
    jobTitle: a.role,
    description: a.bio,
    url: `${BRAND.url}/about/${a.slug}`,
    telephone: `+91${CONTACT.primaryPhone}`,
    worksFor: {
      '@type': 'LocalBusiness',
      /* 🔴 wahi ek @id aur wahi ek naam — upar provider wala comment dekhein */
      '@id': `${BRAND.url}/#localbusiness`,
      name: `${BRAND.name} RO Service Patna`,
      url: BRAND.url,
      telephone: `+91${CONTACT.primaryPhone}`,
      address: {
        '@type': 'PostalAddress',
        addressLocality: CONTACT.address.locality,
        addressRegion: CONTACT.address.state,
        postalCode: CONTACT.address.pincode,
        addressCountry: 'IN',
      },
    },
    knowsAbout: [
      'RO water purifier repair', 'Reverse osmosis membrane replacement',
      'Water TDS measurement', 'UV and UF water purification',
      'Commercial RO plant installation', 'Water quality in Patna, Bihar',
    ],
    hasCredential: a.credentials.map((c) => ({
      '@type': 'EducationalOccupationalCredential',
      credentialCategory: 'Professional experience',
      name: c,
    })),
    workLocation: { '@type': 'Place', name: 'Patna, Bihar, India' },
  };
}

/**
 * HowTo schema — eligible for the step-by-step rich result and heavily used
 * by AI answer engines, which quote procedural content more readily than prose.
 */
export function howToSchema(h: {
  name: string;
  description: string;
  totalTime: string;
  steps: { name: string; text: string }[];
}): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: h.name,
    description: h.description,
    totalTime: h.totalTime,
    step: h.steps.map((s, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: s.name,
      text: s.text,
    })),
  };
}
