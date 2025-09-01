// src/pages/RecommendationsPage.tsx
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonLabel,
  IonThumbnail,
  IonImg,
  IonButton,
  IonSpinner,
  IonToast,
} from "@ionic/react";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../features/auth/AuthProvider";
import { db } from "../lib/firebase/app";
import {
  collection,
  getDocs,
  orderBy,
  query,
  DocumentData,
} from "firebase/firestore";
import { addToWishlist } from "../lib/firebase/db";

type WLItem = {
  id: string;
  title: string;
  authors: string[];
  categories: string[];
};

type Rec = {
  id: string; // "ol:/works/OLxxxxW"
  title: string;
  authors: string[];
  thumbnail: string | null;
  source: "openlibrary";
};

const OPEN_BASE =
  import.meta.env.VITE_OPEN_LIBRARY_BASE || "https://openlibrary.org";

// helpers de carátula (Open Library)
function olCoverFromId(coverId?: number, size: "S" | "M" | "L" = "M") {
  if (!coverId) return null;
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}
function olCoverFromOLID(olid?: string, size: "S" | "M" | "L" = "M") {
  if (!olid) return null;
  return `https://covers.openlibrary.org/b/olid/${encodeURIComponent(olid)}-${size}.jpg`;
}

/** Busca en Open Library y devuelve “Rec” normalizados */
async function searchOL(queryText: string, limit = 20): Promise<Rec[]> {
  if (!queryText.trim()) return [];
  const url = `${OPEN_BASE}/search.json?q=${encodeURIComponent(
    queryText
  )}&limit=${limit}`;
  const res = await fetch(url);
  const json = (await res.json()) as { docs?: unknown[] };

  type OLDoc = {
    key?: string; // "/works/OLxxxxW"
    title?: string;
    author_name?: string[];
    cover_i?: number;
    cover_edition_key?: string;
  };

  const docs = (json.docs ?? []) as OLDoc[];
  const items: Rec[] = [];

  for (const d of docs) {
    if (!d.key || !d.key.startsWith("/works/")) continue;
    const cover =
      olCoverFromId(d.cover_i, "M") ||
      olCoverFromOLID(d.cover_edition_key, "M");

    items.push({
      id: `ol:${d.key}`, // ejemplo: "ol:/works/OL27679682W"
      title: d.title || "Sin título",
      authors: d.author_name ?? [],
      thumbnail: cover,
      source: "openlibrary",
    });
  }
  return items;
}

/** Construye recomendaciones a partir de seeds (autores/categorías) */
async function buildRecommendations(
  seeds: { authors: string[]; categories: string[] },
  excludeIds: Set<string>
): Promise<Rec[]> {
  const queries: string[] = [];
  seeds.authors.slice(0, 3).forEach((a) => queries.push(a));
  seeds.categories.slice(0, 3).forEach((c) => queries.push(c));
  if (queries.length === 0) return [];

  const results: Rec[] = [];
  const seen = new Set<string>();

  for (const q of queries) {
    const found = await searchOL(q, 30);
    for (const b of found) {
      if (excludeIds.has(b.id)) continue; // no recomendar lo ya guardado
      if (seen.has(b.id)) continue;       // sin duplicados
      seen.add(b.id);
      results.push(b);
      if (results.length >= 30) break;
    }
    if (results.length >= 30) break;
  }

  return results;
}

export default function RecommendationsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [recs, setRecs] = useState<Rec[]>([]);
  const [toast, setToast] = useState<string>("");

  // Para dar feedback local de que ya está en favoritos
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  // carga wishlist del usuario y genera seeds
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        if (!user) {
          setRecs([]);
          return;
        }

        const col = collection(db, "users", user.uid, "wishlist");
        const q = query(col, orderBy("addedAt", "desc"));
        const snap = await getDocs(q);

        const wishlist: WLItem[] = snap.docs.map((d) => {
          const data = d.data() as DocumentData;
          return {
            id: d.id,
            title: String(data.title ?? ""),
            authors: Array.isArray(data.authors) ? (data.authors as string[]) : [],
            categories: Array.isArray(data.categories)
              ? (data.categories as string[])
              : [],
          };
        });

        // seeds
        const authorsSet = new Set<string>();
        const catsSet = new Set<string>();
        wishlist.forEach((w) => {
          w.authors.forEach((a) => a && authorsSet.add(a));
          w.categories.forEach((c) => c && catsSet.add(c));
        });

        // los que ya están para deshabilitar botón
        setAddedIds(new Set(wishlist.map((w) => w.id)));

        const exclude = new Set<string>(wishlist.map((w) => w.id));
        const rec = await buildRecommendations(
          { authors: [...authorsSet], categories: [...catsSet] },
          exclude
        );
        setRecs(rec);
      } catch (e) {
        console.error("[recs] error:", e);
        setRecs([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  const emptyMsg = useMemo(() => {
    if (!user) return "Inicia sesión para ver recomendaciones.";
    return "Todavía no tengo suficientes datos. Agrega libros a tu lista de deseos para generar recomendaciones.";
  }, [user]);

  async function addFav(b: Rec, e: React.MouseEvent) {
    // MUY IMPORTANTE: no dejes que el IonItem navegue
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      setToast("Inicia sesión para agregar a Favoritos.");
      return;
    }
    try {
      await addToWishlist(user.uid, b.id, {
        title: b.title,
        authors: b.authors ?? [],
        categories: [], // OL search no trae categorías consistentes
        cover: b.thumbnail ?? null,
        source: "openlibrary",
      });
      console.log("[recs] add ok:", user.uid, b.id);
      // feedback local: deshabilita botón y evita taps repetidos
      setAddedIds((prev) => new Set(prev).add(b.id));
      setToast("Agregado a Favoritos.");
    } catch (err) {
      console.error("[recs] add fav error:", err);
      setToast("No se pudo guardar.");
    }
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Recomendaciones</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        {loading && (
          <div className="ion-padding">
            <IonSpinner name="crescent" />
          </div>
        )}

        {!loading && recs.length === 0 && (
          <div className="ion-padding">
            <p>{emptyMsg}</p>
          </div>
        )}

        <IonList>
          {recs.map((b) => {
            const disabled = addedIds.has(b.id);
            return (
              <IonItem
                key={b.id}
                routerLink={`/book/${encodeURIComponent(b.id)}`}
                detail
              >
                {b.thumbnail ? (
                  <IonThumbnail slot="start">
                    <IonImg src={b.thumbnail} alt={b.title} />
                  </IonThumbnail>
                ) : (
                  <div
                    slot="start"
                    style={{
                      width: 56,
                      height: 84,
                      background: "#eee",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 10,
                      color: "#777",
                      borderRadius: 4,
                    }}
                  >
                    Sin portada
                  </div>
                )}

                <IonLabel>
                  <h2>{b.title}</h2>
                  {!!b.authors.length && <p>{b.authors.join(", ")}</p>}
                </IonLabel>

                <IonButton
                  slot="end"
                  fill="outline"
                  disabled={disabled}
                  onClick={(e) => addFav(b, e)}
                >
                  {disabled ? "En Favoritos" : "+ Favoritos"}
                </IonButton>
              </IonItem>
            );
          })}
        </IonList>

        <IonToast
          isOpen={!!toast}
          message={toast}
          duration={1400}
          onDidDismiss={() => setToast("")}
        />
      </IonContent>
    </IonPage>
  );
}