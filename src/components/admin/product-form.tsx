"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, Copy, Loader2, Plus, Trash2 } from "lucide-react";
import { BAIT_TYPES, CATEGORIES, LINE_TYPES, SPECIES, WATER_CLARITY, label, type Category } from "@/lib/catalog";
import { productInputSchema } from "@/lib/validation";
import { saveProduct } from "@/app/admin/actions";

export type ProductFormValues = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: Category;
  type: string;
  species: string[];
  waterClarity: string[];
  images: string[];
  featured: boolean;
  active: boolean;
  variants: VariantFormValues[];
};

export type VariantFormValues = {
  id?: string;
  sku: string;
  name: string;
  priceCents: number;
  stock: number;
  poundTest: number | null;
  lengthYds: number | null;
  weightOz: number | null;
  color: string | null;
  colorHex: string | null;
  active: boolean;
};

/** Variant rows are edited as strings so partially typed numbers don't jump around. */
type VariantRow = {
  key: string;
  id?: string;
  sku: string;
  name: string;
  price: string;
  stock: string;
  poundTest: string;
  lengthYds: string;
  weightOz: string;
  color: string;
  colorHex: string;
  active: boolean;
};

let rowSeq = 0;
const nextKey = () => `row-${++rowSeq}`;

const toRow = (v?: VariantFormValues): VariantRow => ({
  key: nextKey(),
  id: v?.id,
  sku: v?.sku ?? "",
  name: v?.name ?? "",
  price: v ? (v.priceCents / 100).toFixed(2) : "",
  stock: v ? String(v.stock) : "0",
  poundTest: v?.poundTest?.toString() ?? "",
  lengthYds: v?.lengthYds?.toString() ?? "",
  weightOz: v?.weightOz?.toString() ?? "",
  color: v?.color ?? "",
  colorHex: v?.colorHex ?? "",
  active: v?.active ?? true,
});

const optNum = (s: string) => (s.trim() === "" ? null : Number(s));

function rowToInput(r: VariantRow) {
  return {
    ...(r.id ? { id: r.id } : {}),
    sku: r.sku,
    name: r.name,
    priceCents: r.price.trim() === "" ? NaN : Math.round(Number(r.price) * 100),
    stock: r.stock.trim() === "" ? NaN : Number(r.stock),
    poundTest: optNum(r.poundTest),
    lengthYds: optNum(r.lengthYds),
    weightOz: optNum(r.weightOz),
    color: r.color.trim() || null,
    colorHex: r.colorHex.trim() || null,
    active: r.active,
  };
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const inputCls =
  "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-blaze-500 focus:ring-2 focus:ring-blaze-500/20 focus:outline-none aria-[invalid=true]:border-red-500";
const cellCls =
  "w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-blaze-500 focus:outline-none aria-[invalid=true]:border-red-500 aria-[invalid=true]:bg-red-50";

export function ProductForm({
  productId,
  initial,
  saved,
}: {
  productId: string | null;
  initial: ProductFormValues;
  saved?: boolean;
}) {
  const [values, setValues] = useState(() => ({ ...initial, imagesText: initial.images.join("\n") }));
  const [rows, setRows] = useState<VariantRow[]>(() =>
    initial.variants.length ? initial.variants.map(toRow) : [toRow()],
  );
  const [slugTouched, setSlugTouched] = useState(!!productId);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [showSaved, setShowSaved] = useState(!!saved);
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof typeof values>(k: K, v: (typeof values)[K]) => {
    setShowSaved(false);
    setValues((prev) => ({ ...prev, [k]: v }));
  };
  const setRow = (key: string, patch: Partial<VariantRow>) => {
    setShowSaved(false);
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  };
  const toggle = (k: "species" | "waterClarity", v: string) =>
    set(k, values[k].includes(v) ? values[k].filter((x) => x !== v) : [...values[k], v]);

  const typeOptions = values.category === "LINE" ? LINE_TYPES : BAIT_TYPES;
  const images = values.imagesText
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const err = (path: string) => errors[path];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const input = {
      slug: values.slug.trim(),
      name: values.name,
      tagline: values.tagline.trim() || null,
      description: values.description,
      category: values.category,
      type: values.type,
      species: values.species,
      waterClarity: values.waterClarity,
      images,
      featured: values.featured,
      active: values.active,
      variants: rows.map(rowToInput),
    };

    // Same zod schema as the server, for instant feedback. The server re-validates.
    const parsed = productInputSchema.safeParse(input);
    if (!parsed.success) {
      const fe: Record<string, string> = {};
      for (const issue of parsed.error.issues) fe[issue.path.join(".") || "form"] ??= issue.message;
      setErrors(fe);
      setFormError("Please fix the highlighted fields.");
      return;
    }

    setErrors({});
    setFormError(undefined);
    startTransition(async () => {
      // On success the action redirects; it only returns on failure.
      const result = await saveProduct(productId, input);
      if (result && !result.ok) {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
      }
    });
  }

  const variantErrorCount = Object.keys(errors).filter((k) => k.startsWith("variants")).length;

  return (
    <form onSubmit={submit} noValidate className="space-y-6 pb-24">
      {formError && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-200">
          {formError}
          {variantErrorCount > 0 && " Check the variant rows below."}
        </p>
      )}
      {showSaved && !formError && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800 ring-1 ring-green-200">
          <CheckCircle2 className="size-4" aria-hidden /> Saved. The storefront has been updated.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 rounded-2xl bg-white p-5 shadow-card ring-1 ring-slate-200 lg:col-span-2">
          <h2 className="font-bold text-navy-900">Details</h2>
          <TextField
            label="Name"
            value={values.name}
            error={err("name")}
            maxLength={100}
            onChange={(v) => {
              set("name", v);
              if (!slugTouched) set("slug", slugify(v));
            }}
          />
          <TextField
            label="URL slug"
            value={values.slug}
            error={err("slug")}
            maxLength={80}
            prefix="/products/"
            onChange={(v) => {
              setSlugTouched(true);
              set("slug", v.toLowerCase());
            }}
          />
          <TextField label="Tagline" value={values.tagline} error={err("tagline")} maxLength={140} onChange={(v) => set("tagline", v)} />
          <label className="block">
            <span className="text-sm font-semibold text-navy-900">Description</span>
            <textarea
              value={values.description}
              onChange={(e) => set("description", e.target.value)}
              rows={6}
              maxLength={4000}
              aria-invalid={!!err("description") || undefined}
              className={inputCls}
            />
            <FieldError message={err("description")} />
          </label>
        </section>

        <section className="space-y-4 rounded-2xl bg-white p-5 shadow-card ring-1 ring-slate-200">
          <h2 className="font-bold text-navy-900">Visibility</h2>
          <Check label="Live on storefront" checked={values.active} onChange={(v) => set("active", v)} />
          <Check label="Featured on home page" checked={values.featured} onChange={(v) => set("featured", v)} />

          <h2 className="pt-2 font-bold text-navy-900">Classification</h2>
          <label className="block">
            <span className="text-sm font-semibold text-navy-900">Category</span>
            <select
              value={values.category}
              onChange={(e) => {
                const c = e.target.value as Category;
                set("category", c);
                set("type", (c === "LINE" ? LINE_TYPES : BAIT_TYPES)[0]);
              }}
              className={inputCls}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {label(c)}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-navy-900">Type</span>
            <select value={values.type} onChange={(e) => set("type", e.target.value)} aria-invalid={!!err("type") || undefined} className={inputCls}>
              {typeOptions.map((t) => (
                <option key={t} value={t}>
                  {label(t)}
                </option>
              ))}
            </select>
            <FieldError message={err("type")} />
          </label>
          <fieldset>
            <legend className="text-sm font-semibold text-navy-900">Species</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {SPECIES.map((s) => (
                <Chip key={s} label={label(s)} checked={values.species.includes(s)} onChange={() => toggle("species", s)} />
              ))}
            </div>
            <FieldError message={err("species")} />
          </fieldset>
          <fieldset>
            <legend className="text-sm font-semibold text-navy-900">Water clarity</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {WATER_CLARITY.map((s) => (
                <Chip key={s} label={label(s)} checked={values.waterClarity.includes(s)} onChange={() => toggle("waterClarity", s)} />
              ))}
            </div>
            <FieldError message={err("waterClarity")} />
          </fieldset>
        </section>
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-slate-200">
        <h2 className="font-bold text-navy-900">Images</h2>
        <p className="mt-1 text-sm text-slate-500">
          One path per line, served from this site (e.g. <code className="font-mono">/products/my-lure-1.svg</code>). The first
          is the main image; the second is shown on hover.
        </p>
        <div className="mt-3 grid gap-4 md:grid-cols-[1fr_auto]">
          <div>
            <textarea
              value={values.imagesText}
              onChange={(e) => set("imagesText", e.target.value)}
              rows={3}
              spellCheck={false}
              aria-invalid={Object.keys(errors).some((k) => k.startsWith("images")) || undefined}
              className={`${inputCls} font-mono`}
            />
            <FieldError message={err("images") ?? Object.entries(errors).find(([k]) => k.startsWith("images."))?.[1]} />
          </div>
          <div className="flex gap-2">
            {images.slice(0, 4).map((src) =>
              /^\/[\w\-./]+$/.test(src) && !src.includes("..") ? (
                <Image key={src} src={src} alt="" width={72} height={72} unoptimized className="size-18 rounded-lg bg-slate-100 object-cover ring-1 ring-slate-200" />
              ) : null,
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-navy-900">Variants &amp; stock</h2>
            <p className="text-sm text-slate-500">Prices in USD. Leave specs blank when they don&apos;t apply.</p>
          </div>
          <button
            type="button"
            onClick={() => setRows((rs) => [...rs, toRow()])}
            disabled={rows.length >= 40}
            className="btn-lime"
          >
            <Plus className="size-4" aria-hidden /> Add variant
          </button>
        </div>
        <FieldError message={err("variants")} />

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[1120px] text-left text-sm">
            <thead className="text-xs tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="w-44 px-1 py-2 font-semibold">SKU</th>
                <th className="px-1 py-2 font-semibold">Label</th>
                <th className="w-24 px-1 py-2 font-semibold">Price $</th>
                <th className="w-20 px-1 py-2 font-semibold">Stock</th>
                <th className="w-16 px-1 py-2 font-semibold">Lb</th>
                <th className="w-20 px-1 py-2 font-semibold">Yds</th>
                <th className="w-20 px-1 py-2 font-semibold">Oz</th>
                <th className="px-1 py-2 font-semibold">Color</th>
                <th className="w-32 px-1 py-2 font-semibold">Hex</th>
                <th className="w-12 px-1 py-2 text-center font-semibold">Live</th>
                <th className="w-16 px-1 py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const e = (f: string) => err(`variants.${i}.${f}`);
                const rowErrors = Object.entries(errors).filter(([k]) => k.startsWith(`variants.${i}.`));
                return (
                  <tr key={r.key} className="align-top">
                    <td className="px-1 py-1">
                      <Cell aria-label={`Variant ${i + 1} SKU`} value={r.sku} error={e("sku")} onChange={(v) => setRow(r.key, { sku: v.toUpperCase() })} maxLength={40} className="font-mono" />
                    </td>
                    <td className="px-1 py-1">
                      <Cell aria-label={`Variant ${i + 1} label`} value={r.name} error={e("name")} onChange={(v) => setRow(r.key, { name: v })} maxLength={60} />
                    </td>
                    <td className="px-1 py-1">
                      <Cell aria-label={`Variant ${i + 1} price`} inputMode="decimal" value={r.price} error={e("priceCents")} onChange={(v) => setRow(r.key, { price: v })} />
                    </td>
                    <td className="px-1 py-1">
                      <Cell aria-label={`Variant ${i + 1} stock`} inputMode="numeric" value={r.stock} error={e("stock")} onChange={(v) => setRow(r.key, { stock: v })} />
                    </td>
                    <td className="px-1 py-1">
                      <Cell aria-label={`Variant ${i + 1} pound test`} inputMode="numeric" value={r.poundTest} error={e("poundTest")} onChange={(v) => setRow(r.key, { poundTest: v })} />
                    </td>
                    <td className="px-1 py-1">
                      <Cell aria-label={`Variant ${i + 1} length in yards`} inputMode="numeric" value={r.lengthYds} error={e("lengthYds")} onChange={(v) => setRow(r.key, { lengthYds: v })} />
                    </td>
                    <td className="px-1 py-1">
                      <Cell aria-label={`Variant ${i + 1} weight in ounces`} inputMode="decimal" value={r.weightOz} error={e("weightOz")} onChange={(v) => setRow(r.key, { weightOz: v })} />
                    </td>
                    <td className="px-1 py-1">
                      <Cell aria-label={`Variant ${i + 1} color`} value={r.color} error={e("color")} onChange={(v) => setRow(r.key, { color: v })} maxLength={40} />
                    </td>
                    <td className="px-1 py-1">
                      <div className="flex items-center gap-1">
                        <span
                          className="size-5 shrink-0 rounded-full ring-1 ring-slate-300"
                          style={{ background: /^#[0-9a-f]{6}$/i.test(r.colorHex) ? r.colorHex : "transparent" }}
                          aria-hidden
                        />
                        <Cell aria-label={`Variant ${i + 1} color hex`} value={r.colorHex} error={e("colorHex")} onChange={(v) => setRow(r.key, { colorHex: v })} maxLength={7} placeholder="#rrggbb" className="font-mono" />
                      </div>
                    </td>
                    <td className="px-1 py-1 text-center">
                      <input
                        type="checkbox"
                        aria-label={`Variant ${i + 1} live`}
                        checked={r.active}
                        onChange={(ev) => setRow(r.key, { active: ev.target.checked })}
                        className="mt-2 size-4 accent-blaze-500"
                      />
                    </td>
                    <td className="px-1 py-1">
                      <div className="flex">
                        <button
                          type="button"
                          title="Duplicate"
                          aria-label={`Duplicate variant ${i + 1}`}
                          onClick={() =>
                            setRows((rs) => {
                              const copy = { ...r, key: nextKey(), id: undefined, sku: `${r.sku}-COPY`.slice(0, 40) };
                              return [...rs.slice(0, i + 1), copy, ...rs.slice(i + 1)];
                            })
                          }
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
                        >
                          <Copy className="size-4" />
                        </button>
                        <button
                          type="button"
                          title="Remove"
                          aria-label={`Remove variant ${i + 1}`}
                          disabled={rows.length === 1}
                          onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                      {rowErrors.length > 0 && <span className="sr-only">{rowErrors.map(([, m]) => m).join(". ")}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {variantErrorCount > 0 && (
          <ul className="mt-3 space-y-0.5 text-sm text-red-600">
            {Object.entries(errors)
              .filter(([k]) => k.startsWith("variants."))
              .map(([k, m]) => {
                const [, idx, field] = k.split(".");
                return (
                  <li key={k}>
                    Row {Number(idx) + 1}
                    {field ? ` · ${field}` : ""}: {m}
                  </li>
                );
              })}
          </ul>
        )}
        <p className="mt-3 text-xs text-slate-500">
          Removing a variant that has been ordered hides it instead of deleting it, so order history stays intact.
        </p>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:left-60">
        <div className="flex items-center justify-end gap-3">
          <Link href="/admin/products" className="rounded-full px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">
            Cancel
          </Link>
          <button type="submit" disabled={pending} className="btn-cta">
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {productId ? "Save changes" : "Create product"}
          </button>
        </div>
      </div>
    </form>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-sm text-red-600">{message}</p> : null;
}

function TextField({
  label: text,
  value,
  onChange,
  error,
  maxLength,
  prefix,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  maxLength?: number;
  prefix?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-navy-900">{text}</span>
      <div className="flex items-center">
        {prefix && <span className="mt-1 mr-1 font-mono text-xs text-slate-400">{prefix}</span>}
        <input value={value} onChange={(e) => onChange(e.target.value)} maxLength={maxLength} aria-invalid={!!error || undefined} className={inputCls} />
      </div>
      <FieldError message={error} />
    </label>
  );
}

function Cell({
  value,
  onChange,
  error,
  className = "",
  ...rest
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <input
      {...rest}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-invalid={!!error || undefined}
      title={error}
      className={`${cellCls} ${className}`}
    />
  );
}

function Check({ label: text, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2.5 text-sm font-medium text-navy-900">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-blaze-500" />
      {text}
    </label>
  );
}

function Chip({ label: text, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label
      className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition has-focus-visible:ring-2 has-focus-visible:ring-blaze-500 ${
        checked ? "bg-navy-900 text-white ring-navy-900" : "bg-white text-slate-700 ring-slate-300 hover:ring-slate-400"
      }`}
    >
      <input type="checkbox" checked={checked} onChange={onChange} className="sr-only" />
      {text}
    </label>
  );
}
