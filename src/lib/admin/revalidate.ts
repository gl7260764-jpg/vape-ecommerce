import "server-only";
import { updateTag } from "next/cache";

// One helper per resource, called from create, update AND delete. Server actions only (updateTag).
// A failed invalidation is logged, never allowed to fail a write that already succeeded.

function expire(tags: string[]) {
  for (const tag of tags) {
    try {
      updateTag(tag);
    } catch (error) {
      console.error(`could not expire cache tag "${tag}"`, error);
    }
  }
}

const productTags = (slugs: (string | null | undefined)[]) =>
  slugs.filter((s): s is string => Boolean(s)).map((s) => `product:${s}`);

/**
 * Everything in the store: all ~1,600 pages go stale and rebuild as they're next visited. For changes that can
 * leave a dead link or a wrong name on OTHER pages: categories, brands, and a product deleted, archived,
 * unpublished or given a new address.
 *
 * Tags: every storefront read is cached under "catalog"; the listing reads (home, shop, category, brand,
 * sitemap, blog picks) also under "listings"; a product page also under "product:<slug>".
 */
export function refreshCatalog(...productSlugs: (string | null | undefined)[]) {
  expire(["catalog", ...productTags(productSlugs)]);
}

/**
 * A product's own page plus the listings it shows up in — the common case, a product added or edited in place.
 * Other products' pages (their "related" row, the header picks) catch up within a week: rebuilding every page in
 * the store on each save was a large part of the Vercel CPU bill.
 */
export function refreshProducts(...productSlugs: (string | null | undefined)[]) {
  expire(["listings", ...productTags(productSlugs)]);
}

/** Shipping methods shown at checkout. */
export function refreshShipping() {
  expire(["shipping"]);
}

/** The newsletter pop-up's settings, read by every store page. */
export function refreshNewsletter() {
  expire(["newsletter"]);
}

/** The business details (ABN, address) shown on the About page. */
export function refreshStoreProfile() {
  expire(["store-profile"]);
}
