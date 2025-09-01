// src/pages/ReaderPage.tsx
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonSpinner,
  IonText
} from "@ionic/react";
import { useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { getBookByEncodedId } from "../lib/books/api";
import { useAuth } from "../features/auth/AuthProvider";
import { getReadingProgress, saveReadingProgress } from "../lib/firebase/db";

type RouteParams = { id: string };

const OL_BASE = import.meta.env.VITE_OPEN_LIBRARY_BASE || "https://openlibrary.org";

export default function ReaderPage() {
  const { id } = useParams<RouteParams>();
  const decodedId = decodeURIComponent(id);
  const { user } = useAuth();

  const [title, setTitle] = useState<string>("Lector");
  const [loading, setLoading] = useState(true);
  const [embedUrl, setEmbedUrl] = useState<string | null>(null);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);

  // Carga título + intenta recuperar progreso (opcional) para “lastOpenedAt”
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const b = await getBookByEncodedId(decodedId);
        setTitle(b?.title || "Lector");
        if (user) {
          await getReadingProgress(user.uid, decodedId); // si existe, lo usa solo para "touch"
          // marca apertura (no cambia progreso)
          await saveReadingProgress(user.uid, decodedId, 0, { touchedAt: Date.now() });
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    })();
  }, [decodedId, user]);

  // Construye visor embebido según la fuente
  useEffect(() => {
    (async () => {
      if (decodedId.startsWith("google:")) {
        const volumeId = decodedId.slice("google:".length);
        // Visor oficial de Google Books (preview si está permitido)
        setEmbedUrl(`https://books.google.com/books?id=${encodeURIComponent(volumeId)}&printsec=frontcover&output=embed`);
        setFallbackUrl(`https://books.google.com/books?id=${encodeURIComponent(volumeId)}`);
        return;
      }

      if (decodedId.startsWith("ol:")) {
        const workKey = decodedId.slice("ol:".length); // "/works/OLxxxxW"
        setFallbackUrl(`${OL_BASE}${workKey}`);

        // Intentamos encontrar una edición con ocaid para Internet Archive
        try {
          const edRes = await fetch(`${OL_BASE}${workKey}/editions.json?limit=50`);
          const edJson = await edRes.json();
          const entries: any[] = edJson?.entries || [];
          const withOcaid = entries.find((e: any) => e.ocaid);
          if (withOcaid?.ocaid) {
            const ocaid = withOcaid.ocaid as string;
            setEmbedUrl(`https://archive.org/embed/${encodeURIComponent(ocaid)}?ui=full`);
            return;
          }
        } catch {
          // ignore y usamos fallback
        }

        // Si no hay edición legible, embedUrl queda null y mostraremos un aviso + link
        setEmbedUrl(null);
        return;
      }

      // fuente desconocida
      setEmbedUrl(null);
      setFallbackUrl(null);
    })();
  }, [decodedId]);

  const frame = useMemo(() => {
    if (!embedUrl) return null;
    return (
      <iframe
        title="reader"
        src={embedUrl}
        style={{ width: "100%", height: "80vh", border: "0" }}
        allow="fullscreen"
      />
    );
  }, [embedUrl]);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{title}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        {loading && (
          <div className="ion-padding">
            <IonSpinner name="crescent" />
          </div>
        )}

        {!loading && frame}

        {!loading && !frame && (
          <div className="ion-padding">
            <IonText>
              <p>
                No pude incrustar un visor para este libro.{" "}
                {fallbackUrl ? (
                  <>
                    Puedes intentar leerlo en{" "}
                    <a href={fallbackUrl} target="_blank" rel="noreferrer">
                      esta página externa
                    </a>.
                  </>
                ) : (
                  "No hay enlace de lectura disponible."
                )}
              </p>
              <p style={{ opacity: 0.7, marginTop: 12 }}>
                Nota: Google Books solo permite preview si el editor lo habilita. Open Library
                requiere que exista una edición con copia digital en Internet Archive (ocaid).
              </p>
            </IonText>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
}