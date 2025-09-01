// src/lib/recommendations/reco.ts
import { listWishlist } from "../firebase/db";
import { searchOpenLibrary, Book } from "../books/api";

type WLItem = {
  id: string;
  title?: string;
  authors?: string[];
  categories?: string[];
  cover?: string;
  source?: "google" | "openlibrary";
};

export async function getUserSeeds(uid: string): Promise<{ authors: string[]; categories: string[] }> {
  const wlRaw = await listWishlist(uid);
  const wl = wlRaw as WLItem[];
  const authors = new Set<string>();
  const categories = new Set<string>();

  for (const it of wl) {
    (it.authors || []).forEach((a) => a && authors.add(a));
    (it.categories || []).forEach((c) => c && categories.add(c));
  }
  return { authors: [...authors], categories: [...categories] };
}

export async function getRecommendationsBySeeds(
  authors: string[],
  categories: string[],
  limit = 20
): Promise<Book[]> {
  const queries: string[] = [];
  authors.slice(0, 3).forEach((a) => queries.push(a));
  categories.slice(0, 3).forEach((c) => queries.push(c));

  if (queries.length === 0) return [];

  const results: Book[] = [];
  const seen = new Set<string>();

  for (const q of queries) {
    const found = await searchOpenLibrary(q);
    for (const b of found) {
      if (!seen.has(b.id)) {
        results.push(b);
        seen.add(b.id);
        if (results.length >= limit) break;
      }
    }
    if (results.length >= limit) break;
  }

  return results;
}
