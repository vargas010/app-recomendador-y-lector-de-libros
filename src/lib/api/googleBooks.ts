import { ENV } from "../../config/env";

export async function searchGoogleBooks(q: string, startIndex = 0, maxResults = 20) {
  const url = new URL(`${ENV.GOOGLE_BOOKS_BASE}/volumes`);
  url.searchParams.set("q", q);
  url.searchParams.set("startIndex", String(startIndex));
  url.searchParams.set("maxResults", String(maxResults));
  if (ENV.GOOGLE_BOOKS_API_KEY) url.searchParams.set("key", ENV.GOOGLE_BOOKS_API_KEY);

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error("Error buscando en Google Books");
  return res.json();
}
