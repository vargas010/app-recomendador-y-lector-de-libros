// src/pages/WishlistPage.tsx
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
} from "@ionic/react";
import { useEffect, useState } from "react";
import { useAuth } from "../features/auth/AuthProvider";
import { db } from "../lib/firebase/app";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  DocumentData,
} from "firebase/firestore";
import { removeFromWishlist } from "../lib/firebase/db";

type WLDoc = {
  /** ID del documento en Firestore (url-encoded) */
  id: string;
  /** ID original del libro (con “/” si es Open Library) */
  rawId: string;
  title: string;
  authors?: string[];
  categories?: string[];
  cover?: string | null;
  source?: "google" | "openlibrary";
  addedAt?: unknown;
};

export default function WishlistPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<WLDoc[]>([]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const col = collection(db, "users", user.uid, "wishlist");
    const qy = query(col, orderBy("addedAt", "desc"));

    // Suscripción en tiempo real
    const unsub = onSnapshot(
      qy,
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data() as DocumentData;
          return {
            id: d.id, // <- docId (url-encoded)
            rawId: (data.rawId as string) || d.id, // <- ID original para route
            title: String(data.title ?? ""),
            authors: (data.authors as string[] | undefined) ?? [],
            categories: (data.categories as string[] | undefined) ?? [],
            cover: (data.cover as string | undefined) ?? null,
            source: data.source as "google" | "openlibrary" | undefined,
            addedAt: data.addedAt,
          } as WLDoc;
        });
        setItems(list);
        setLoading(false);
      },
      (err) => {
        console.error("[wishlist] snapshot error:", err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [user]);

  if (!user) {
    return (
      <IonPage>
        <IonHeader>
          <IonToolbar>
            <IonTitle>Favoritos</IonTitle>
          </IonToolbar>
        </IonHeader>
        <IonContent className="ion-padding">
          <p>Inicia sesión para ver tu lista de deseos.</p>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Favoritos</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        {loading && (
          <div className="ion-padding">
            <IonSpinner name="crescent" />
          </div>
        )}

        {!loading && items.length === 0 && (
          <div className="ion-padding">
            <p>No tienes libros en Favoritos todavía.</p>
          </div>
        )}

        <IonList>
          {items.map((it) => (
            <IonItem
              key={it.id}
              // Usa el ID original para la ruta; siempre encodeURIComponent para el URL
              routerLink={`/book/${encodeURIComponent(it.rawId || it.id)}`}
              detail
            >
              {it.cover && (
                <IonThumbnail slot="start">
                  <IonImg src={it.cover} />
                </IonThumbnail>
              )}
              <IonLabel>
                <h2>{it.title}</h2>
                {!!it.authors?.length && <p>{it.authors.join(", ")}</p>}
                {!!it.categories?.length && (
                  <p style={{ opacity: 0.7 }}>{it.categories.join(" • ")}</p>
                )}
              </IonLabel>
              <IonButton
                slot="end"
                fill="outline"
                color="danger"
                onClick={async (e) => {
                  e.preventDefault(); // evita navegar al botón
                  try {
                    // aquí enviamos el **doc id** (url-encoded), no el rawId
                    await removeFromWishlist(user.uid, it.id);
                  } catch (err) {
                    console.error("[wishlist] remove error:", err);
                  }
                }}
              >
                Quitar
              </IonButton>
            </IonItem>
          ))}
        </IonList>
      </IonContent>
    </IonPage>
  );
}