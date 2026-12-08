/**
 * Seed script — idempotent (safe to run repeatedly).
 *   npm run db:seed
 *
 * Upserts the catalog by product slug / variant SKU, and creates the first admin
 * from SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD (no credentials are hard-coded).
 */
import { config } from "dotenv";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { products } from "./data/products";
import { emailSchema, passwordSchema } from "../src/lib/validation";

config({ path: ".env.local" });
config();

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (see .env.example)");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

async function seedCatalog() {
  for (const p of products) {
    const data = {
      name: p.name,
      tagline: p.tagline,
      description: p.description,
      category: p.category,
      type: p.type,
      species: p.species,
      waterClarity: p.waterClarity,
      images: [`/products/${p.slug}-1.svg`, `/products/${p.slug}-2.svg`],
      featured: p.featured ?? false,
    };
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      create: { slug: p.slug, ...data },
      update: data,
    });

    for (const v of p.variants) {
      const vData = {
        name: v.name,
        priceCents: v.priceCents,
        stock: v.stock,
        poundTest: v.poundTest ?? null,
        lengthYds: v.lengthYds ?? null,
        weightOz: v.weightOz ?? null,
        color: v.color ?? null,
        colorHex: v.colorHex ?? null,
      };
      await prisma.productVariant.upsert({
        where: { sku: v.sku },
        create: { sku: v.sku, productId: product.id, ...vData },
        update: vData,
      });
    }
  }
  const variantCount = products.reduce((n, p) => n + p.variants.length, 0);
  console.log(`✓ Catalog: ${products.length} products, ${variantCount} variants`);
}

async function seedAdmin() {
  const rawEmail = process.env.SEED_ADMIN_EMAIL;
  const rawPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!rawEmail || !rawPassword) {
    console.log("• Skipping admin user (set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to create one)");
    return;
  }
  const email = emailSchema.parse(rawEmail);
  const pw = passwordSchema.safeParse(rawPassword);
  if (!pw.success) {
    throw new Error(`SEED_ADMIN_PASSWORD is too weak: ${pw.error.issues.map((i) => i.message).join(", ")}`);
  }
  const passwordHash = await bcrypt.hash(pw.data, 12);
  await prisma.user.upsert({
    where: { email },
    // Only promote an existing user; never silently reset their password.
    update: { role: "ADMIN" },
    create: { email, name: "Store Admin", passwordHash, role: "ADMIN" },
  });
  console.log(`✓ Admin user: ${email}`);
}

async function main() {
  await seedCatalog();
  await seedAdmin();
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
