import "server-only";
import { eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { productVariants, products } from "@/db/schema";

export type CartItem = {
  variantId: number;
  productId: number;
  slug: string;
  name: string;
  sku: string;
  size: string;
  price: number; // kopecks, variant price or product price
  oldPrice: number | null;
  isMarkdown: boolean;
  /** Units available now; 0 for inactive products. */
  stock: number;
  image: { src: string; alt: string } | null;
};

// Literal `products.id`: see the note on correlated subqueries in catalog.ts.
const imagePath = sql<
  string | null
>`(SELECT i.path FROM product_images i WHERE i.product_id = products.id ORDER BY i.sort LIMIT 1)`;

/** Fresh price and stock for the variants in a browser cart (unknown ids are skipped). */
export async function getCartItems(variantIds: number[]): Promise<CartItem[]> {
  if (!variantIds.length) return [];
  const rows = await getDb()
    .select({
      variantId: productVariants.id,
      productId: products.id,
      slug: products.slug,
      name: products.name,
      sku: products.sku,
      size: productVariants.size,
      variantPrice: productVariants.price,
      price: products.price,
      oldPrice: products.oldPrice,
      defectNote: products.defectNote,
      isActive: products.isActive,
      stock: productVariants.stock,
      imagePath,
    })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .where(inArray(productVariants.id, variantIds));

  return rows.map((r) => ({
    variantId: r.variantId,
    productId: r.productId,
    slug: r.slug,
    name: r.name,
    sku: r.sku,
    size: r.size,
    price: r.variantPrice ?? r.price,
    oldPrice: r.oldPrice,
    isMarkdown: r.defectNote !== null,
    stock: r.isActive ? r.stock : 0,
    image: r.imagePath ? { src: `/products/${r.imagePath}`, alt: r.name } : null,
  }));
}
