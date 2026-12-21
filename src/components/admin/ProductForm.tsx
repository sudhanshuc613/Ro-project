'use client';

/**
 * ProductForm — full create/edit UI for the catalog.
 *
 * Images can be uploaded directly from the admin's computer or phone camera
 * (drag-drop, file picker, or Ctrl+V). They are compressed to WebP and stored
 * via media.service.ts — Vercel Blob when a token exists, otherwise Postgres.
 * Pasting an existing path or CDN URL still works for anything already hosted.
 */
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { toast } from 'sonner';
import { FILTER_FACETS } from '@/lib/constants';
import ImageUploader from '@/components/admin/ImageUploader';
import BrandPicker from '@/components/admin/BrandPicker';
import SeoAssistant from '@/components/admin/SeoAssistant';
import {
  SPEC_TEMPLATES, HSN_HINTS, suggestAltText, scoreProductSeo,
  type ProductSeoInput,
} from '@/lib/seo/product-seo';
/* 9 Oct 2026 — owner: "specification ko suggest kiya kar ya khud si bhar diya
   kar ki ye ye to hota hi hai". SPEC_TEMPLATES sirf khaali rows deta tha;
   ye engine product ke NAAM se values bhi bhar deta hai. */
import {
  autofillSpecs, mergeSpecs, countFilled,
  SPEC_KEY_SUGGESTIONS, SPEC_VALUE_SUGGESTIONS,
  type ProductKind,
} from '@/lib/seo/spec-autofill';
/* 9 Oct 2026 — live product "Apple Alfa" me 3 spec galat bhare gaye the
   (Power Consumption me ₹30, Technology me "Korea"). Ab form khud pakadta hai. */
import { validateSpec, validateAllSpecs } from '@/lib/seo/spec-validate';

interface Option { id: string; name: string }

export interface ProductFormData {
  id?: string;
  name: string;
  sku: string;
  slug: string;
  type: string;
  categoryId: string;
  brandId: string;
  shortDescription: string;
  description: string;
  mrp: number;
  sellingPrice: number;
  costPrice: number;
  taxRate: number;
  hsnCode: string;
  stockQuantity: number;
  lowStockThreshold: number;
  purificationTech: string[];
  warrantyMonths: number;
  storageLitres: number;
  capacityLph: number;
  isPanIndia: boolean;
  requiresInstallation: boolean;
  freeShipping: boolean;
  isFeatured: boolean;
  status: string;
  /* 🔴 21 Dec — rating/soldCount pehle sirf seed (code) me the, admin se
     badalne ka koi raasta nahi tha. Google Ads ke liye ye dikhna zaroori
     hai ki ye number maalik ke control me hain. */
  ratingAvg: number;
  ratingCount: number;
  soldCount: number;
  images: { url: string; altText: string; isPrimary: boolean }[];
  specifications: { specGroup: string; specKey: string; specValue: string }[];
  seo: { metaTitle: string; metaDescription: string; metaKeywords: string };
}

const EMPTY: ProductFormData = {
  name: '', sku: '', slug: '', type: 'NEW_RO', categoryId: '', brandId: '',
  shortDescription: '', description: '',
  mrp: 0, sellingPrice: 0, costPrice: 0, taxRate: 18, hsnCode: '',
  stockQuantity: 0, lowStockThreshold: 5,
  purificationTech: [], warrantyMonths: 12, storageLitres: 0, capacityLph: 0,
  isPanIndia: true, requiresInstallation: false, freeShipping: false, isFeatured: false,
  status: 'DRAFT',
  ratingAvg: 0, ratingCount: 0, soldCount: 0,
  images: [
    { url: '', altText: '', isPrimary: true },
    { url: '', altText: '', isPrimary: false },
  ],
  specifications: [{ specGroup: 'General', specKey: '', specValue: '' }],
  seo: { metaTitle: '', metaDescription: '', metaKeywords: '' },
};

const TABS = ['Basic', 'Pricing', 'Images', 'Specs', 'SEO', 'SEO Coach'] as const;

/**
 * URL-safe slug. Must stay lowercase: on 18 Aug 2026 a product saved with the
 * slug "Grand-Forest-ro-booster-pump-75-gpd-24v" served 200 on the uppercase
 * URL and 404 on the lowercase one everyone actually types, which splits
 * Google's view of the page in two.
 */
function cleanSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 180);
}

export default function ProductForm({
  initial, categories, brands,
}: {
  initial?: Partial<ProductFormData>;
  categories: Option[];
  brands: Option[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Basic');
  const [f, setF] = useState<ProductFormData>({ ...EMPTY, ...initial });
  const [brandList, setBrandList] = useState<Option[]>(brands);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(f.id);
  const up = <K extends keyof ProductFormData>(k: K, v: ProductFormData[K]) =>
    setF((p) => ({ ...p, [k]: v }));

  /* ── Live SEO input, shared by the coach tab and the header badge ── */
  const brandName = brandList.find((b) => b.id === f.brandId)?.name ?? '';
  const categoryName = categories.find((c) => c.id === f.categoryId)?.name ?? '';
  const seoInput: ProductSeoInput = useMemo(() => ({
    name: f.name, brandName, type: f.type, categoryName,
    purificationTech: f.purificationTech,
    storageLitres: f.storageLitres, capacityLph: f.capacityLph,
    sellingPrice: f.sellingPrice, mrp: f.mrp,
    warrantyMonths: f.warrantyMonths,
    shortDescription: f.shortDescription, description: f.description,
    slug: f.slug, sku: f.sku, hsnCode: f.hsnCode,
    images: f.images, specifications: f.specifications, seo: f.seo,
  }), [f, brandName, categoryName]);

  const seoScore = useMemo(() => scoreProductSeo(seoInput), [seoInput]);

  /** Fill the spec table with the right template for this product type. */
  function loadSpecTemplate() {
    const tpl = SPEC_TEMPLATES[f.type] ?? SPEC_TEMPLATES.NEW_RO;
    const existing = f.specifications.filter((s) => s.specKey.trim() && s.specValue.trim());
    const have = new Set(existing.map((s) => s.specKey.toLowerCase()));
    const merged = [...existing, ...tpl.filter((t) => !have.has(t.specKey.toLowerCase()))];
    up('specifications', merged);
    toast.success(`${tpl.length} spec rows aa gaye — value bhar do`);
  }

  /**
   * SMART AUTO-FILL — product ke naam se values khud bhar deta hai.
   * Jo naam se pakka pata nahi chalta (dimensions, EAN, exact warranty) wo
   * khaali rehta hai, taki galat data save na ho.
   */
  function smartFillSpecs() {
    if (!f.name.trim()) {
      toast.error('Pehle product ka naam likho — usi se spec nikalta hai');
      return;
    }
    const rows = autofillSpecs(f.name, (f.type as ProductKind) || 'NEW_RO');
    const { filled, total } = countFilled(rows);
    up('specifications', mergeSpecs(f.specifications, rows));
    toast.success(`${filled}/${total} spec khud bhar gaye — baaki khaali hain, check kar lo`);
  }

  /** Write a unique, descriptive alt text into every image that has none. */
  function fillAltTexts() {
    let n = 0;
    up('images', f.images.map((img, i) => {
      if (!img.url.trim() || img.altText.trim().length >= 12) return img;
      n++;
      return { ...img, altText: suggestAltText(seoInput, i) };
    }));
    toast.success(n ? `${n} image ka alt text bhar diya` : 'Sab alt text pehle se bhare hue hain');
  }

  /** Auto-generate slug from name unless the user has typed their own. */
  function onNameChange(name: string) {
    const autoSlug = cleanSlug(name);
    setF((p) => ({
      ...p,
      name,
      slug: !isEdit ? autoSlug : p.slug,
    }));
  }

  const discount = f.mrp > f.sellingPrice ? Math.round(((f.mrp - f.sellingPrice) / f.mrp) * 100) : 0;
  const margin = f.costPrice > 0 ? Math.round(((f.sellingPrice - f.costPrice) / f.sellingPrice) * 100) : null;

  async function save() {
    setSaving(true);
    setErrors({});
    try {
      const payload = {
        ...f,
        images: f.images.filter((i) => i.url.trim()),
        specifications: f.specifications.filter((s) => s.specKey.trim() && s.specValue.trim()),
      };

      const res = await fetch(isEdit ? `/api/products/${f.id}` : '/api/products', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.errors) {
          setErrors(data.errors);
          const first = Object.entries(data.errors)[0];
          toast.error(`${first[0]}: ${(first[1] as string[])[0]}`);
        } else {
          toast.error(data.message ?? 'Save failed');
        }
        return;
      }

      toast.success(isEdit ? 'Product updated' : 'Product created');
      router.push('/admin/products');
      router.refresh();
    } catch {
      toast.error('Something went wrong');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === t ? 'bg-navy-700 text-white' : 'bg-white text-navy-700 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {t}
            {t === 'SEO Coach' && (
              <span
                className={`ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                  seoScore.score >= 85 ? 'bg-emerald-100 text-emerald-700'
                    : seoScore.score >= 60 ? 'bg-amber-100 text-amber-700'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {seoScore.score}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        {/* ── BASIC ── */}
        {tab === 'Basic' && (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Product Name" error={errors.name?.[0]} required full>
              <input value={f.name} onChange={(e) => onNameChange(e.target.value)}
                placeholder="Aqua Perl Pure 8L RO + UV + UF Water Purifier" className={inp} />
            </Field>

            <Field label="SKU" error={errors.sku?.[0]} required hint="Unique code, e.g. AQN-RO-8L-001">
              <input value={f.sku} onChange={(e) => up('sku', e.target.value.toUpperCase())} className={inp} />
            </Field>

            <Field
              label="URL Slug"
              error={errors.slug?.[0]}
              hint={
                isEdit
                  ? '⚠️ Ye URL hai. Live product ka slug badla to Google ka indexed page 404 ho jayega.'
                  : 'Naam se auto-fill. Sirf chhote akshar, number aur dash.'
              }
            >
              <input
                value={f.slug}
                onChange={(e) => up('slug', cleanSlug(e.target.value))}
                className={inp}
              />
              {isEdit && initial?.slug && f.slug !== initial.slug && (
                <p className="mt-1 rounded-lg bg-red-50 px-2.5 py-2 text-xs font-semibold text-red-700">
                  🔴 Slug badal raha hai: <code>{initial.slug}</code> → <code>{f.slug}</code>
                  <br />
                  Purana URL 404 ho jayega. Save karne ke baad admin se redirect zaroor jodo.
                </p>
              )}
            </Field>

            <Field label="Type" required>
              <select value={f.type} onChange={(e) => up('type', e.target.value)} className={inp}>
                <option value="NEW_RO">New RO Purifier</option>
                <option value="SPARE_PART">Spare Part</option>
                <option value="COMMERCIAL_PLANT">Commercial Plant</option>
                <option value="ACCESSORY">Accessory</option>
              </select>
            </Field>

            <Field label="Category" error={errors.categoryId?.[0]} required>
              <select value={f.categoryId} onChange={(e) => up('categoryId', e.target.value)} className={inp}>
                <option value="">Select category…</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>

            <Field
              label="Brand"
              hint="List me na mile to naam type karke '+ naya brand banao' dabao"
            >
              <BrandPicker
                brands={brandList}
                value={f.brandId}
                onChange={(id) => up('brandId', id)}
                onBrandsChange={setBrandList}
              />
            </Field>

            <Field label="Short Description" hint="Shown on the product card and in search results" full>
              <textarea rows={2} value={f.shortDescription}
                onChange={(e) => up('shortDescription', e.target.value)} className={inp} />
            </Field>

            <Field label="Full Description" hint="Basic HTML allowed: <p>, <ul>, <li>, <strong>" full>
              <textarea rows={5} value={f.description}
                onChange={(e) => up('description', e.target.value)} className={inp} />
            </Field>

            <Field label="Purification Technology" full>
              <div className="flex flex-wrap gap-2">
                {FILTER_FACETS.purificationTech.map((t) => {
                  const on = f.purificationTech.includes(t.value);
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() =>
                        up('purificationTech',
                          on ? f.purificationTech.filter((x) => x !== t.value) : [...f.purificationTech, t.value])
                      }
                      className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                        on ? 'bg-aqua-500 text-white' : 'bg-slate-100 text-navy-700 hover:bg-slate-200'
                      }`}
                    >
                      {t.value.replace(/_/g, ' ')}
                    </button>
                  );
                })}
              </div>
            </Field>

            <Field label="Status">
              <select value={f.status} onChange={(e) => up('status', e.target.value)} className={inp}>
                <option value="DRAFT">Draft (hidden)</option>
                <option value="ACTIVE">Active (live on site)</option>
                <option value="OUT_OF_STOCK">Out of Stock</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </Field>

            <div className="space-y-2 md:col-span-2">
              <Toggle label="Featured on homepage" checked={f.isFeatured} onChange={(v) => up('isFeatured', v)} />
              <Toggle label="Ships pan-India" checked={f.isPanIndia} onChange={(v) => up('isPanIndia', v)} />
              <Toggle label="Requires installation" checked={f.requiresInstallation} onChange={(v) => up('requiresInstallation', v)} />
              <Toggle label="Free shipping" checked={f.freeShipping} onChange={(v) => up('freeShipping', v)} />
            </div>

            {/* ══ Rating / social proof — 21 Dec ══
                Ye teen number pehle seed file me likhe hue the aur admin se
                badle hi nahi ja sakte the. Ab yahan se control hota hai.
                ⚠️ Jhoothi rating Google Ads policy ka ulanghan hai. */}
            <div className="md:col-span-2 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
              <p className="font-display text-sm font-bold text-navy-700">
                Rating &amp; Reviews
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-800">
                ⚠️ Sirf ASLI review ka number daalo. Jhoothi rating Google Ads
                ki &quot;misrepresentation&quot; policy me aati hai aur account band ho
                sakta hai. Review count 0 rakhoge to page par rating dikhegi hi
                nahi &mdash; wahi sabse safe hai.
              </p>
              <div className="mt-3 grid gap-4 md:grid-cols-3">
                <Field label="Rating (0 - 5)" hint="Jaise 4.5">
                  <input type="number" step="0.1" min={0} max={5} className={inp}
                    value={f.ratingAvg}
                    onChange={(e) => up('ratingAvg', Math.min(5, Math.max(0, Number(e.target.value))))} />
                </Field>
                <Field label="Kitne review" hint="0 = page par kuch nahi dikhega">
                  <input type="number" min={0} className={inp}
                    value={f.ratingCount}
                    onChange={(e) => up('ratingCount', Math.max(0, Number(e.target.value)))} />
                </Field>
                <Field label="Kitne bike (sold)" hint="20 se kam = page par nahi dikhega">
                  <input type="number" min={0} className={inp}
                    value={f.soldCount}
                    onChange={(e) => up('soldCount', Math.max(0, Number(e.target.value)))} />
                </Field>
              </div>
            </div>
          </div>
        )}

        {/* ── PRICING ── */}
        {tab === 'Pricing' && (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="MRP (₹)" error={errors.mrp?.[0]} required>
              <input type="number" value={f.mrp || ''} onChange={(e) => up('mrp', Number(e.target.value))} className={inp} />
            </Field>

            <Field label="Selling Price (₹)" error={errors.sellingPrice?.[0]} required
              hint={discount > 0 ? `${discount}% discount shown to customer` : undefined}>
              <input type="number" value={f.sellingPrice || ''} onChange={(e) => up('sellingPrice', Number(e.target.value))} className={inp} />
            </Field>

            <Field label="Cost Price (₹)" hint={margin !== null ? `Your margin: ${margin}%` : 'Admin only — never shown publicly'}>
              <input type="number" value={f.costPrice || ''} onChange={(e) => up('costPrice', Number(e.target.value))} className={inp} />
            </Field>

            <Field label="GST Rate (%)">
              <input type="number" value={f.taxRate} onChange={(e) => up('taxRate', Number(e.target.value))} className={inp} />
            </Field>

            <Field label="HSN Code" hint="GST invoice ke liye. Neeche se chunno ya khud likho." full>
              <input
                value={f.hsnCode}
                onChange={(e) => up('hsnCode', e.target.value.replace(/[^0-9]/g, '').slice(0, 12))}
                placeholder="84213900"
                className={inp}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {HSN_HINTS.map((h) => (
                  <button
                    key={h.code}
                    type="button"
                    onClick={() => { up('hsnCode', h.code); up('taxRate', h.gst); }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      f.hsnCode === h.code ? 'bg-aqua-500 text-white' : 'bg-slate-100 text-navy-700 hover:bg-slate-200'
                    }`}
                    title={`${h.label} · GST ${h.gst}%`}
                  >
                    {h.code} — {h.label}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Stock Quantity" required>
              <input type="number" value={f.stockQuantity} onChange={(e) => up('stockQuantity', Number(e.target.value))} className={inp} />
            </Field>

            <Field label="Low Stock Alert Below">
              <input type="number" value={f.lowStockThreshold} onChange={(e) => up('lowStockThreshold', Number(e.target.value))} className={inp} />
            </Field>

            <Field label="Warranty (months)">
              <input type="number" value={f.warrantyMonths} onChange={(e) => up('warrantyMonths', Number(e.target.value))} className={inp} />
            </Field>

            <Field label={f.type === 'COMMERCIAL_PLANT' ? 'Capacity (LPH)' : 'Storage (Litres)'}>
              <input
                type="number"
                value={f.type === 'COMMERCIAL_PLANT' ? f.capacityLph || '' : f.storageLitres || ''}
                onChange={(e) =>
                  f.type === 'COMMERCIAL_PLANT'
                    ? up('capacityLph', Number(e.target.value))
                    : up('storageLitres', Number(e.target.value))
                }
                className={inp}
              />
            </Field>

            {f.mrp > 0 && f.sellingPrice > f.mrp && (
              <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 md:col-span-2">
                Selling price cannot be higher than MRP.
              </p>
            )}
          </div>
        )}

        {/* ── IMAGES ── */}
        {tab === 'Images' && (
          <div className="space-y-4">
            {/* Upload straight from the computer / phone camera */}
            <ImageUploader
              folder="products"
              multiple
              onUploaded={(uploaded) => {
                setF((p) => {
                  const filled = p.images.filter((x) => x.url.trim());
                  const incoming = uploaded.map((u) => ({
                    url: u.url,
                    altText: p.name ? `${p.name} — product photo` : '',
                    isPrimary: false,
                  }));
                  const merged = [...filled, ...incoming].slice(0, 5);
                  if (merged.length && !merged.some((x) => x.isPrimary)) merged[0].isPrimary = true;
                  // Keep at least two slots visible so the form still guides them
                  while (merged.length < 2) merged.push({ url: '', altText: '', isPrimary: false });
                  return { ...p, images: merged };
                });
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-aqua-50 p-3 ring-1 ring-aqua-100">
              <p className="text-xs text-navy-700">
                <strong>Alt text SEO ke liye zaroori hai.</strong> Google Images se bhi customer aate hain.
              </p>
              <button
                type="button"
                onClick={fillAltTexts}
                className="rounded-lg bg-aqua-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-aqua-600"
              >
                Khaali alt text bhar do
              </button>
            </div>

            <details className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
              <summary className="cursor-pointer text-xs font-bold text-navy-700">
                Or paste an image link instead
              </summary>
              <p className="mt-2 text-xs text-muted">
                A path like <code className="rounded bg-white px-1.5">/products/kent-grand.jpg</code>{' '}
                (file already in the repo) or a full CDN URL both work. Edit the boxes below.
              </p>
            </details>

            {f.images.map((img, i) => (
              <div key={i} className="rounded-xl border border-slate-200 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-bold text-navy-700">
                    Image {i + 1} {img.isPrimary && <span className="ml-1 rounded bg-aqua-500 px-2 py-0.5 text-[10px] text-white">PRIMARY</span>}
                  </p>
                  <div className="flex gap-2">
                    {!img.isPrimary && (
                      <button
                        type="button"
                        onClick={() => up('images', f.images.map((x, j) => ({ ...x, isPrimary: j === i })))}
                        className="text-xs font-bold text-aqua-600 hover:underline"
                      >
                        Make primary
                      </button>
                    )}
                    {f.images.length > 2 && (
                      <button
                        type="button"
                        onClick={() => up('images', f.images.filter((_, j) => j !== i))}
                        className="text-xs font-bold text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-[100px,1fr]">
                  <div className="relative aspect-square overflow-hidden rounded-lg bg-slate-50">
                    {img.url ? (
                      <Image src={img.url} alt="" fill sizes="100px" className="object-contain p-1"
                        onError={() => {}} unoptimized />
                    ) : (
                      <span className="grid h-full place-items-center text-2xl text-slate-300">🖼️</span>
                    )}
                  </div>
                  <div className="space-y-2">
                    <input
                      value={img.url}
                      onChange={(e) => up('images', f.images.map((x, j) => j === i ? { ...x, url: e.target.value } : x))}
                      placeholder="/products/your-image.jpg"
                      className={inp}
                    />
                    <input
                      value={img.altText}
                      onChange={(e) => up('images', f.images.map((x, j) => j === i ? { ...x, altText: e.target.value } : x))}
                      placeholder="Alt text for SEO — describe the image"
                      className={inp}
                    />
                  </div>
                </div>
              </div>
            ))}

            {f.images.length < 5 && (
              <button
                type="button"
                onClick={() => up('images', [...f.images, { url: '', altText: '', isPrimary: false }])}
                className="w-full rounded-xl border-2 border-dashed border-slate-300 py-3 text-sm font-bold text-navy-600 hover:border-aqua-400 hover:bg-aqua-50"
              >
                + Add image ({f.images.length}/5)
              </button>
            )}
          </div>
        )}

        {/* ── SPECS ── */}
        {tab === 'Specs' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-aqua-50 p-3 ring-1 ring-aqua-100">
              <p className="flex-1 text-xs text-navy-700">
                <strong>Spec table long-tail search pakadta hai</strong> — &ldquo;8 litre ro purifier&rdquo;,
                &ldquo;2000 tds ro&rdquo; jaise search yahi se match hote hain. GTIN/EAN row bharoge to
                Google Shopping me ~20% zyada click aate hain.
              </p>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  onClick={smartFillSpecs}
                  title="Product ke naam se spec values khud bhar deta hai"
                  className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-navy-800"
                >
                  ✨ Naam se khud bharo
                </button>
                <button
                  type="button"
                  onClick={loadSpecTemplate}
                  className="rounded-lg bg-aqua-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-aqua-600"
                >
                  {f.type === 'SPARE_PART' ? 'Spare part' : f.type === 'COMMERCIAL_PLANT' ? 'RO plant' : f.type === 'ACCESSORY' ? 'Accessory' : 'RO purifier'} ka khaali template
                </button>
              </div>
            </div>
            <p className="text-sm text-muted">
              These appear in the specification table on the product page.
              Jo value <strong>khaali</strong> hai use khud bharo — engine sirf wahi bharta hai
              jo naam se pakka pata chalta hai.
            </p>
            {(() => {
              const { errors: specErr, warns: specWarn } = validateAllSpecs(f.specifications, f.name);
              if (!specErr && !specWarn) {
                return f.specifications.some((x) => x.specKey.trim() && x.specValue.trim()) ? (
                  <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
                    ✓ Sab spec value theek lag rahi hain
                  </p>
                ) : null;
              }
              return (
                <p className={`rounded-xl px-3 py-2 text-xs font-bold ring-1 ${
                  specErr ? 'bg-red-50 text-red-800 ring-red-200' : 'bg-amber-50 text-amber-900 ring-amber-200'
                }`}>
                  {specErr > 0 && `🔴 ${specErr} value galat lag rahi hai`}
                  {specErr > 0 && specWarn > 0 && ' · '}
                  {specWarn > 0 && `⚠️ ${specWarn} par dhyan do`}
                  {' '}— neeche us row ke saath likha hai kya karna hai. Save rukega nahi, par theek kar lo.
                </p>
              );
            })()}
            {Object.entries(SPEC_KEY_SUGGESTIONS).map(([g, keys]) => (
              <datalist key={g} id={`speckeys-${g}`}>
                {keys.map((k) => <option key={k} value={k} />)}
              </datalist>
            ))}
            {f.specifications.map((sp, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[130px,1fr,1fr,auto]">
                <select
                  value={sp.specGroup}
                  onChange={(e) => up('specifications', f.specifications.map((x, j) => j === i ? { ...x, specGroup: e.target.value } : x))}
                  className={inp}
                >
                  <option>General</option>
                  <option>Purification</option>
                  <option>Electrical</option>
                  <option>Dimensions</option>
                </select>
                <input
                  list={`speckeys-${sp.specGroup}`}
                  value={sp.specKey}
                  onChange={(e) => up('specifications', f.specifications.map((x, j) => j === i ? { ...x, specKey: e.target.value } : x))}
                  placeholder="Storage Capacity" className={inp}
                />
                <input
                  list={SPEC_VALUE_SUGGESTIONS[sp.specKey] ? `specvals-${i}` : undefined}
                  value={sp.specValue}
                  onChange={(e) => up('specifications', f.specifications.map((x, j) => j === i ? { ...x, specValue: e.target.value } : x))}
                  placeholder="8 Litres" className={inp}
                />
                {SPEC_VALUE_SUGGESTIONS[sp.specKey] && (
                  <datalist id={`specvals-${i}`}>
                    {SPEC_VALUE_SUGGESTIONS[sp.specKey].map((v) => <option key={v} value={v} />)}
                  </datalist>
                )}
                {(() => {
                  const issue = validateSpec(sp.specKey, sp.specValue, f.name);
                  if (!issue) return null;
                  const bad = issue.level === 'error';
                  return (
                    <div className={`sm:col-span-4 -mt-1 rounded-lg px-3 py-2 text-xs leading-relaxed ring-1 ${
                      bad ? 'bg-red-50 text-red-800 ring-red-200' : 'bg-amber-50 text-amber-900 ring-amber-200'
                    }`}>
                      <span className="font-bold">{bad ? '🔴 Ye galat lag raha hai: ' : '⚠️ Dhyan do: '}</span>
                      {issue.message}
                      {issue.suggestion && (
                        <button
                          type="button"
                          onClick={() => up('specifications', f.specifications.map((x, j) =>
                            j === i ? { ...x, specValue: issue.suggestion as string } : x))}
                          className="ml-2 rounded-md bg-navy-900 px-2 py-0.5 font-bold text-white hover:bg-navy-800"
                        >
                          &ldquo;{issue.suggestion}&rdquo; laga do
                        </button>
                      )}
                    </div>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => up('specifications', f.specifications.filter((_, j) => j !== i))}
                  className="rounded-lg px-3 text-red-600 hover:bg-red-50"
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => up('specifications', [...f.specifications, { specGroup: 'General', specKey: '', specValue: '' }])}
              className="w-full rounded-xl border-2 border-dashed border-slate-300 py-3 text-sm font-bold text-navy-600 hover:border-aqua-400 hover:bg-aqua-50"
            >
              + Add specification
            </button>
          </div>
        )}

        {/* ── SEO ── */}
        {tab === 'SEO' && (
          <div className="space-y-4">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-muted">Google preview</p>
              <p className="truncate text-[15px] text-[#1a0dab]">{f.seo.metaTitle || f.name || 'Product title'}</p>
              <p className="truncate text-xs text-[#006621]">rokadoctor.in/products/{f.slug || 'slug'}</p>
              <p className="line-clamp-2 text-[13px] text-[#545454]">
                {f.seo.metaDescription || f.shortDescription || 'No description set'}
              </p>
            </div>

            <Field label="Meta Title" hint={`${f.seo.metaTitle.length} / 60 characters`} full>
              <input value={f.seo.metaTitle}
                onChange={(e) => up('seo', { ...f.seo, metaTitle: e.target.value })}
                placeholder="Auto-generated from product name if left blank" className={inp} />
            </Field>

            <Field label="Meta Description" hint={`${f.seo.metaDescription.length} / 155 characters`} full>
              <textarea rows={3} value={f.seo.metaDescription}
                onChange={(e) => up('seo', { ...f.seo, metaDescription: e.target.value })} className={inp} />
            </Field>

            <Field label="Keywords" hint="Comma separated" full>
              <input value={f.seo.metaKeywords}
                onChange={(e) => up('seo', { ...f.seo, metaKeywords: e.target.value })}
                placeholder="RO purifier, water purifier online, Kent RO price" className={inp} />
            </Field>

            <button
              type="button"
              onClick={() => setTab('SEO Coach')}
              className="w-full rounded-xl border-2 border-dashed border-aqua-300 py-3 text-sm font-bold text-aqua-700 hover:bg-aqua-50"
            >
              🎯 SEO Coach kholo — ready-made title, description aur keywords
            </button>
          </div>
        )}

        {/* ── SEO COACH ── */}
        {tab === 'SEO Coach' && (
          <SeoAssistant
            data={seoInput}
            onApplyTitle={(v) => { up('seo', { ...f.seo, metaTitle: v }); toast.success('Title lag gaya'); }}
            onApplyDescription={(v) => { up('seo', { ...f.seo, metaDescription: v }); toast.success('Description lag gaya'); }}
            onApplyKeywords={(v) => up('seo', { ...f.seo, metaKeywords: v })}
            onApplyName={(v) => { setF((p) => ({ ...p, name: v })); toast.success('Product name update ho gaya'); }}
            onGoTo={(t) => setTab(t as (typeof TABS)[number])}
          />
        )}
      </div>

      {/* Save bar */}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg">
        <button
          onClick={save}
          disabled={saving}
          className="rounded-xl bg-aqua-500 px-7 py-3 font-bold text-white transition hover:bg-aqua-600 disabled:opacity-60"
        >
          {saving ? 'Saving…' : isEdit ? 'Update Product' : 'Create Product'}
        </button>
        <button
          onClick={() => router.push('/admin/products')}
          className="rounded-xl border border-slate-200 px-6 py-3 font-bold text-navy-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        {f.status === 'DRAFT' && (
          <p className="text-sm text-muted">
            Status is <strong>Draft</strong> — set it to Active on the Basic tab to show it on the site.
          </p>
        )}
        {f.status === 'ACTIVE' && seoScore.criticalOpen > 0 && (
          <button
            type="button"
            onClick={() => setTab('SEO Coach')}
            className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-100 hover:bg-red-100"
          >
            ⚠ {seoScore.criticalOpen} zaroori SEO cheez baaki hai — dekho
          </button>
        )}
      </div>
    </div>
  );
}

const inp =
  'w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-aqua-500 focus:outline-none focus:ring-2 focus:ring-aqua-100';

function Field({
  label, hint, error, required, full, children,
}: {
  label: string; hint?: string; error?: string; required?: boolean; full?: boolean; children: React.ReactNode;
}) {
  return (
    <label className={`block ${full ? 'md:col-span-2' : ''}`}>
      <span className="mb-1 block text-sm font-semibold text-navy-700">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
      {!error && hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5">
      <input
        type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-slate-300 text-aqua-500 focus:ring-aqua-400"
      />
      <span className="text-sm text-navy-700">{label}</span>
    </label>
  );
}
