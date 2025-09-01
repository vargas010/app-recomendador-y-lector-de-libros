// src/lib/firebase/db.ts
import { db } from "./app";
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
  limit as qLimit,
  onSnapshot,
  DocumentData,
} from "firebase/firestore";

/** Quita undefined (y deja arrays aunque estén vacíos) */
function sanitize(obj: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    out[k] = v;
  }
  return out;
}

/* ===================== WISHLIST ===================== */

export async function addToWishlist(
  userId: string,
  bookId: string, // p.ej. "google:abc" o "ol:/works/OL123W"
  data: {
    title: string;
    authors?: string[];
    cover?: string | null;
    categories?: string[];
    source: "google" | "openlibrary";
  }
) {
  const docId = encodeURIComponent(bookId); // ✅ soporta '/'

  const cleaned = sanitize({
    title: data.title,
    authors: data.authors ?? [],
    cover: data.cover ?? null,
    categories: data.categories ?? [],
    source: data.source,
    rawId: bookId, // ID original para las rutas
    addedAt: serverTimestamp(),
  });

  const ref = doc(db, "users", userId, "wishlist", docId);
  await setDoc(ref, cleaned, { merge: true });
}

export async function removeFromWishlist(userId: string, storedDocId: string) {
  const ref = doc(db, "users", userId, "wishlist", storedDocId);
  await deleteDoc(ref);
}

export async function listWishlist(userId: string) {
  const col = collection(db, "users", userId, "wishlist");
  const qy = query(col, orderBy("addedAt", "desc"));
  const snap = await getDocs(qy);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/* ===================== READING PROGRESS ===================== */

export async function saveReadingProgress(
  userId: string,
  bookId: string,
  progress: number,
  position?: unknown
) {
  const ref = doc(db, "users", userId, "history", bookId);
  await setDoc(
    ref,
    { lastOpenedAt: serverTimestamp(), progress, position: position ?? null },
    { merge: true }
  );
}

export async function getReadingProgress(userId: string, bookId: string) {
  const ref = doc(db, "users", userId, "history", bookId);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
}

/* ===================== SEARCH HISTORY ===================== */
/** Guarda una búsqueda del usuario */
export async function logSearchQuery(userId: string, queryText: string) {
  if (!queryText.trim()) return;
  const colRef = collection(db, "users", userId, "searches");
  // usamos ID aleatorio (add-like) con setDoc+doc() para mantener el mismo import
  const randomId = Math.random().toString(36).slice(2);
  const ref = doc(colRef, randomId);
  const data = sanitize({
    query: queryText.trim(),
    createdAt: serverTimestamp(),
  });
  await setDoc(ref, data);
}

/** Devuelve las últimas N búsquedas (por si quieres usarlo sin listener) */
export async function listSearchHistory(
  userId: string,
  max: number = 30
): Promise<Array<{ id: string; query: string; createdAt?: unknown }>> {
  const colRef = collection(db, "users", userId, "searches");
  const qy = query(colRef, orderBy("createdAt", "desc"), qLimit(max));
  const snap = await getDocs(qy);
  return snap.docs.map((d) => {
    const data = d.data() as DocumentData;
    return {
      id: d.id,
      query: String(data.query ?? ""),
      createdAt: data.createdAt,
    };
  });
}

/** Listener en tiempo real del historial */
export function listenSearchHistory(
  userId: string,
  cb: (
    items: Array<{ id: string; query: string; createdAt?: unknown }>
  ) => void,
  max: number = 50
) {
  const colRef = collection(db, "users", userId, "searches");
  const qy = query(colRef, orderBy("createdAt", "desc"), qLimit(max));
  return onSnapshot(qy, (snap) => {
    const items = snap.docs.map((d) => {
      const data = d.data() as DocumentData;
      return {
        id: d.id,
        query: String(data.query ?? ""),
        createdAt: data.createdAt,
      };
    });
    cb(items);
  });
}

/** Borra TODO el historial del usuario */
export async function clearSearchHistory(userId: string) {
  const colRef = collection(db, "users", userId, "searches");
  const snap = await getDocs(colRef);
  const tasks = snap.docs.map((d) => deleteDoc(d.ref));
  await Promise.all(tasks);
}
