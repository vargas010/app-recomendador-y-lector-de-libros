// src/pages/ProfilePage.tsx
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonButton,
} from "@ionic/react";
import { useAuth } from "../features/auth/AuthProvider";
import SearchHistory from "../features/profile/SearchHistory";

export default function ProfilePage() {
  const { user, signInGoogle, signOut } = useAuth();

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Perfil</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        {!user ? (
          <>
            <IonCard>
              <IonCardHeader>
                <IonCardTitle>Invitado</IonCardTitle>
              </IonCardHeader>
              <IonCardContent>
                <p>Inicia sesión para ver tu perfil y tu historial.</p>
                <IonButton onClick={signInGoogle}>Iniciar sesión con Google</IonButton>
              </IonCardContent>
            </IonCard>
          </>
        ) : (
          <>
            <IonCard>
              <IonCardHeader>
                <IonCardTitle>Cuenta</IonCardTitle>
              </IonCardHeader>
              <IonCardContent>
                <p><strong>UID:</strong> {user.uid}</p>
                <p><strong>Email:</strong> {user.email}</p>
                <IonButton color="medium" onClick={signOut}>Cerrar sesión</IonButton>
              </IonCardContent>
            </IonCard>

            {/* 🧠 Aquí va el historial */}
            <SearchHistory />
          </>
        )}
      </IonContent>
    </IonPage>
  );
}
