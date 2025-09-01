// src/features/profile/SearchHistory.tsx
import {
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonList,
  IonItem,
  IonLabel,
  IonButton,
  IonIcon,
  IonText,
} from "@ionic/react";
import { trashOutline, timeOutline } from "ionicons/icons";
import { useEffect, useState } from "react";
import { useAuth } from "../../features/auth/AuthProvider";
import { clearSearchHistory, listenSearchHistory } from "../../lib/firebase/db";

type Item = { id: string; query: string; createdAt?: unknown };

export default function SearchHistory() {
  const { user } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }
    const unsub = listenSearchHistory(user.uid, setItems, 50);
    return () => unsub();
  }, [user]);

  if (!user) return null;

  return (
    <IonCard>
      <IonCardHeader
        className="ion-align-items-center ion-justify-content-between"
        style={{ display: "flex" }}
      >
        <IonCardTitle style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <IonIcon icon={timeOutline} />
          Historial de búsqueda
        </IonCardTitle>
        <IonButton
          size="small"
          fill="outline"
          color="danger"
          onClick={async () => {
            if (clearing || items.length === 0) return;
            setClearing(true);
            try {
              await clearSearchHistory(user.uid);
            } finally {
              setClearing(false);
            }
          }}
        >
          <IonIcon icon={trashOutline} slot="start" />
          Limpiar
        </IonButton>
      </IonCardHeader>

      <IonCardContent>
        {items.length === 0 ? (
          <IonText color="medium">Aún no hay búsquedas.</IonText>
        ) : (
          <IonList lines="full">
            {items.map((it) => (
              <IonItem key={it.id}>
                <IonLabel>{it.query}</IonLabel>
              </IonItem>
            ))}
          </IonList>
        )}
      </IonCardContent>
    </IonCard>
  );
}
