import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent,
  IonButton, IonImg, IonSpinner, IonToast
} from "@ionic/react";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { Book, getBookByEncodedId } from "../lib/books/api";
import { useAuth } from "../features/auth/AuthProvider";
import { addToWishlist, removeFromWishlist, listWishlist } from "../lib/firebase/db";

type RouteParams = { id: string };

export default function BookDetailPage() {
  const { id } = useParams<RouteParams>();
  const decodedId = decodeURIComponent(id);
  const { user } = useAuth();

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [inWishlist, setInWishlist] = useState(false);
  const [toastMsg, setToastMsg] = useState<string>("");

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const b = await getBookByEncodedId(decodedId);
        setBook(b);
      } finally {
        setLoading(false);
      }
    })();
  }, [decodedId]);

  useEffect(() => {
    (async () => {
      if (user) {
        try {
          const wl = await listWishlist(user.uid);
          setInWishlist(wl.some((it: any) => it.id === decodedId));
        } catch (e) {
          console.error("[wishlist] list error:", e);
        }
      } else {
        setInWishlist(false);
      }
    })();
  }, [user, decodedId]);

  async function toggleWishlist() {
    if (!user) {
      setToastMsg("Primero inicia sesión para usar Favoritos.");
      return;
    }
    if (!book) return;

    try {
      if (inWishlist) {
        await removeFromWishlist(user.uid, decodedId);
        setInWishlist(false);
        setToastMsg("Quitado de Favoritos.");
      } else {
        await addToWishlist(user.uid, decodedId, {
          title: book.title,
          authors: book.authors,
          cover: book.thumbnail,
          categories: book.categories,
          source: book.source,
        });
        setInWishlist(true);
        setToastMsg("Agregado a Favoritos.");
      }
    } catch (e: unknown) {
      console.error("[wishlist] toggle error:", e);
      const msg = (e as { code?: string })?.code || "Error guardando en Firestore";
      setToastMsg(`No se pudo guardar: ${msg}`);
    }
  }

  if (loading) {
    return (
      <IonPage><IonContent className="ion-padding"><IonSpinner name="crescent" /></IonContent></IonPage>
    );
  }

  if (!book) {
    return (
      <IonPage>
        <IonHeader><IonToolbar><IonTitle>Detalle</IonTitle></IonToolbar></IonHeader>
        <IonContent className="ion-padding">No se encontró el libro.</IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <IonHeader><IonToolbar><IonTitle>{book.title}</IonTitle></IonToolbar></IonHeader>
      <IonContent className="ion-padding">
        {book.thumbnail && <IonImg src={book.thumbnail} alt={book.title} />}
        <h2>{book.title}</h2>
        {!!book.authors?.length && <p><strong>Autor(es):</strong> {book.authors.join(", ")}</p>}
        {book.publishedDate && <p><strong>Publicado:</strong> {book.publishedDate}</p>}
        {book.description && <p>{book.description}</p>}

        <IonButton expand="block" onClick={toggleWishlist}>
          {inWishlist ? "Quitar de Favoritos" : "Agregar a Favoritos"}
        </IonButton>

        <IonButton expand="block" color="secondary" routerLink={`/reader/${encodeURIComponent(decodedId)}`}>
          Leer libro
        </IonButton>

        <IonToast
          isOpen={!!toastMsg}
          message={toastMsg}
          duration={1600}
          position="bottom"
          onDidDismiss={() => setToastMsg("")}
        />
      </IonContent>
    </IonPage>
  );
}