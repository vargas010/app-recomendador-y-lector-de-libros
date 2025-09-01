import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButton } from "@ionic/react";
import { useAuth } from "../features/auth/AuthProvider";

export default function LoginPage() {
  const { signInGoogle } = useAuth();
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Iniciar sesión</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <IonButton expand="block" onClick={signInGoogle}>Continuar con Google</IonButton>
      </IonContent>
    </IonPage>
  );
}
