import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth-guards";
import { idSchema } from "@/lib/validation";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";
import { loadProductForm } from "../load";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const product = await loadProductForm(id);
  if (!product) notFound();
  const { saved } = await searchParams;

  return (
    <>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-navy-900">
        <ArrowLeft className="size-4" aria-hidden /> Inventory
      </Link>
      <PageHeader
        title={product.values.name}
        actions={
          product.active ? (
            <Link href={`/products/${product.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blaze-600 hover:underline">
              View on store <ExternalLink className="size-4" aria-hidden />
            </Link>
          ) : undefined
        }
      />
      {/* Re-mount after each save so the form reflects what was stored. */}
      <ProductForm key={product.updatedAt.toISOString()} productId={id} initial={product.values} saved={saved === "1"} />
    </>
  );
}
