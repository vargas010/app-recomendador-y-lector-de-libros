// src/pages/SearchPage.tsx
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonSearchbar,
  IonButton,
  IonIcon,
  IonGrid,
  IonRow,
  IonCol,
  IonList,
  IonItem,
  IonLabel,
  IonThumbnail,
  IonImg,
  IonSpinner,
  IonToast,
} from "@ionic/react";
import { searchOutline, heartOutline } from "ionicons/icons";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../features/auth/AuthProvider";
import { searchBooks, Book } from "../lib/books/api";
import { addToWishlist } from "../lib/firebase/db";
import { logSearchQuery } from "../lib/firebase/db";

export default function SearchPage() {
  const { user } = useAuth();

  // UI state
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Book[]>([]);
  const [toast, setToast] = useState<string>("");

  // Para evitar loguear la misma búsqueda consecutiva
  const lastLoggedRef = useRef<string>("");

  async function runSearch() {
    const q = query.trim();
    if (!q) {
      setResults([]);
      return;
    }

    setLoading(true);
    try {
      // 🔹 Guarda en historial si hay usuario y cambió el término
      if (user && q !== lastLoggedRef.current) {
        try {
          await logSearchQuery(user.uid, q);
          lastLoggedRef.current = q;
        } catch (e) {
          // no rompemos la búsqueda si falla el log
          console.warn("[search] logSearchQuery error:", e);
        }
      }

      const data = await searchBooks(q);
      setResults(data);
    } catch (e) {
      console.error("[search] error:", e);
      setToast("No se pudo realizar la búsqueda.");
    } finally {
      setLoading(false);
    }
  }

  // Opcional: correr búsqueda si venimos con un término en la URL más adelante
  useEffect(() => {
    // Si quieres auto-buscar cuando el usuario escribe (sin botón),
    // descomenta esto y agrega un pequeño debounce.
    // runSearch();
  }, []);

  async function addFav(b: Book, e: React.MouseEvent) {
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
        categories: b.categories ?? [],
        cover: b.thumbnail ?? null,
        source: b.source,
      });
      setToast("Agregado a Favoritos.");
    } catch (err) {
      console.error("[search] add fav error:", err);
      setToast("No se pudo guardar.");
    }
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Buscar</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">
        <IonGrid>
          <IonRow className="ion-align-items-center">
            <IonCol size="9" sizeMd="10">
              <IonSearchbar
                placeholder="Título, autor, tema…"
                value={query}
                onIonChange={(e) => setQuery(e.detail.value ?? "")}
                onKeyUp={(e) => {
                  if (e.key === "Enter") runSearch();
                }}
              />
            </IonCol>
            <IonCol size="3" sizeMd="2" className="ion-text-right">
              {/* 👇🏻 Botón de Buscar explícito */}
              <IonButton onClick={runSearch}>
                <IonIcon icon={searchOutline} slot="start" />
                Buscar
              </IonButton>
            </IonCol>
          </IonRow>
        </IonGrid>

        {loading && (
          <div className="ion-padding">
            <IonSpinner name="crescent" />
          </div>
        )}

        {!loading && results.length === 0 && query.trim() && (
          <div className="ion-padding">
            <p>No se encontraron resultados para “{query}”.</p>
          </div>
        )}

        {!loading && results.length > 0 && (
          <IonList>
            {results.map((b) => (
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
                  {!!b.authors?.length && <p>{b.authors.join(", ")}</p>}
                </IonLabel>

                <IonButton
                  slot="end"
                  fill="outline"
                  onClick={(e) => addFav(b, e)}
                >
                  <IonIcon icon={heartOutline} slot="start" />
                  Favoritos
                </IonButton>
              </IonItem>
            ))}
          </IonList>
        )}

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