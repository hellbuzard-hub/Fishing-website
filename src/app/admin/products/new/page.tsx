import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth-guards";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm, type ProductFormValues } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "New product" };

const EMPTY: ProductFormValues = {
  slug: "",
  name: "",
  tagline: "",
  description: "",
  category: "BAIT",
  type: "SOFT_PLASTIC",
  species: [],
  waterClarity: [],
  images: ["/products/placeholder.svg"],
  featured: false,
  active: false,
  variants: [],
};

export default async function NewProductPage() {
  await requireAdmin();
  return (
    <>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-navy-900">
        <ArrowLeft className="size-4" aria-hidden /> Inventory
      </Link>
      <PageHeader title="New product" description="New products start hidden — tick “Live on storefront” when ready." />
      <ProductForm productId={null} initial={EMPTY} />
    </>
  );
}
