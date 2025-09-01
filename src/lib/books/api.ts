import axios from "axios";

const GOOGLE_BASE = import.meta.env.VITE_GOOGLE_BOOKS_BASE || "https://www.googleapis.com/books/v1";
const GOOGLE_KEY = import.meta.env.VITE_GOOGLE_BOOKS_API_KEY || ""; // puede estar vacío
const OL_BASE = import.meta.env.VITE_OPEN_LIBRARY_BASE || "https://openlibrary.org";

/** Modelo normalizado */
export type Book = {
  id: string;                         // "google:<volumeId>" | "ol:/works/OLxxxxxW"
  source: "google" | "openlibrary";
  title: string;
  authors: string[];
  thumbnail?: string;
  categories?: string[];
  publishedDate?: string;
  description?: string;
};

/** ---- Tipos de respuestas ---- */
// Google Books
type GoogleBooksItem = {
  id?: string;
  volumeInfo?: {
    title?: string;
    authors?: string[];
    description?: string;
    publishedDate?: string;
    categories?: string[];
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  };
};
type GoogleBooksSearchResponse = { items?: GoogleBooksItem[] };

// Open Library (búsqueda)
type OpenLibraryDoc = {
  key?: string; // "/works/OL12345W"
  title?: string;
  author_name?: string[];
  cover_i?: number;
  first_publish_year?: number;
  subject?: string[];
};
type OpenLibrarySearchResponse = { docs?: OpenLibraryDoc[] };

// Open Library (detalle)
type OpenLibraryWork = {
  title?: string;
  description?: string | { value?: string };
  covers?: number[];
  subjects?: string[];
};

/** ---- Normalizadores ---- */
function normalizeGoogle(item: GoogleBooksItem): Book {
  const vol = item.volumeInfo ?? {};
  const thumb = vol.imageLinks?.thumbnail || vol.imageLinks?.smallThumbnail;
  return {
    id: `google:${item.id ?? ""}`,
    source: "google",
    title: vol.title ?? "Sin título",
    authors: vol.authors ?? [],
    thumbnail: thumb,
    categories: vol.categories,
    publishedDate: vol.publishedDate,
    description: vol.description,
  };
}
function normalizeOpenLibraryFromSearch(doc: OpenLibraryDoc): Book {
  const cover =
    typeof doc.cover_i === "number"
      ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
      : undefined;
  return {
    id: `ol:${doc.key ?? ""}`,
    source: "openlibrary",
    title: doc.title ?? "Sin título",
    authors: doc.author_name ?? [],
    thumbnail: cover,
    publishedDate: doc.first_publish_year ? String(doc.first_publish_year) : undefined,
    categories: doc.subject,
    description: undefined,
  };
}

/** ---- BÚSQUEDA ---- */
export async function searchGoogleBooks(query: string): Promise<Book[]> {
  const url =
    `${GOOGLE_BASE}/volumes?q=${encodeURIComponent(query)}` +
    (GOOGLE_KEY ? `&key=${GOOGLE_KEY}` : "");
  const { data } = await axios.get<GoogleBooksSearchResponse>(url);
  return (data.items ?? []).map(normalizeGoogle);
}

export async function searchOpenLibrary(query: string): Promise<Book[]> {
  const url = `${OL_BASE}/search.json?q=${encodeURIComponent(query)}`;
  const { data } = await axios.get<OpenLibrarySearchResponse>(url);
  return (data.docs ?? []).map(normalizeOpenLibraryFromSearch);
}

export async function searchBooks(query: string): Promise<Book[]> {
  const [g, o] = await Promise.allSettled([searchGoogleBooks(query), searchOpenLibrary(query)]);
  const google = g.status === "fulfilled" ? g.value : [];
  const openlib = o.status === "fulfilled" ? o.value : [];
  return [...google, ...openlib];
}

/** ---- DETALLE ---- */
export async function getGoogleBookById(volumeId: string): Promise<Book | null> {
  if (!volumeId) return null;
  const url =
    `${GOOGLE_BASE}/volumes/${encodeURIComponent(volumeId)}` +
    (GOOGLE_KEY ? `?key=${GOOGLE_KEY}` : "");
  const { data } = await axios.get<GoogleBooksItem>(url);
  if (!data || !data.id) return null;
  return normalizeGoogle(data);
}

export async function getOpenLibraryWorkByKey(workKey: string): Promise<Book | null> {
  // workKey ej: "/works/OL46241W"
  if (!workKey || !workKey.startsWith("/works/")) return null;
  const { data } = await axios.get<OpenLibraryWork>(`${OL_BASE}${workKey}.json`);

  const covers = Array.isArray(data.covers) ? data.covers : [];
  const coverUrl = covers.length
    ? `https://covers.openlibrary.org/b/id/${covers[0]}-M.jpg`
    : undefined;

  let description: string | undefined;
  if (typeof data.description === "string") description = data.description;
  else if (data.description && typeof data.description === "object") description = data.description.value;

  return {
    id: `ol:${workKey}`,
    source: "openlibrary",
    title: data.title ?? "Sin título",
    authors: [], // Para autores habría que llamar a /authors; lo omitimos por ahora
    thumbnail: coverUrl,
    categories: data.subjects,
    description,
  };
}

/** Punto único para detalle por id codificado */
export async function getBookByEncodedId(encodedId: string): Promise<Book | null> {
  if (!encodedId) return null;
  if (encodedId.startsWith("google:")) {
    const volumeId = encodedId.slice("google:".length);
    return getGoogleBookById(volumeId);
  }
  if (encodedId.startsWith("ol:")) {
    const workKey = encodedId.slice("ol:".length);
    return getOpenLibraryWorkByKey(workKey);
  }
  return null;
}