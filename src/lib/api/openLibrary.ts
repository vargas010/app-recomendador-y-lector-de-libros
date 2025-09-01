import { ENV } from "../../config/env";

export async function searchOpenLibrary(q: string, page = 1) {
  const url = new URL(`${ENV.OPEN_LIBRARY_BASE}/search.json`);
  url.searchParams.set("q", q);
  url.searchParams.set("page", String(page));
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error("Error buscando en Open Library");
  return res.json();
}
