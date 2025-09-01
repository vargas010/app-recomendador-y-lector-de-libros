import "@ionic/react/css/core.css";
import "@ionic/react/css/normalize.css";
import "@ionic/react/css/structure.css";
import "@ionic/react/css/typography.css";
import "@ionic/react/css/padding.css";
import "@ionic/react/css/float-elements.css";
import "@ionic/react/css/text-alignment.css";
import "@ionic/react/css/text-transformation.css";
import "@ionic/react/css/flex-utils.css";
import "@ionic/react/css/display.css";

import "./theme/variables.css";

import {
  setupIonicReact,
  IonApp,
  IonTabs,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
} from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";
import { Route, Redirect } from "react-router-dom"; // v5: Route + Redirect
import { useEffect } from "react";
import { usePrefs } from "./storage/prefs";

import { searchOutline, bookOutline, heartOutline, personOutline } from "ionicons/icons";

import SearchPage from "./pages/SearchPage";
import RecommendationsPage from "./pages/RecommendationsPage";
import WishlistPage from "./pages/WishlistPage";
import ProfilePage from "./pages/ProfilePage";
import BookDetailPage from "./pages/BookDetailPage";
import ReaderPage from "./pages/ReaderPage";
import PrivateRoute from "./features/auth/PrivateRoute";
import LoginPage from "./pages/LoginPage";

setupIonicReact();

export default function App() {
  const loadPrefs = usePrefs((s) => s.load);
  useEffect(() => void loadPrefs(), [loadPrefs]);

  return (
    <IonApp>
      <IonReactRouter>
        <IonTabs>
          <IonRouterOutlet>
            {/* Redirect raíz */}
            <Route path="/" exact component={() => <Redirect to="/search" />} />

            {/* Públicas */}
            <Route path="/login" exact component={LoginPage} />
            <Route path="/search" exact component={SearchPage} />
            <Route path="/recommendations" exact component={RecommendationsPage} />
            <Route path="/book/:id" exact component={BookDetailPage} />

            {/* Privadas */}
            <PrivateRoute path="/wishlist" exact component={WishlistPage} />
            <PrivateRoute path="/profile" exact component={ProfilePage} />
            <PrivateRoute path="/reader/:id" exact component={ReaderPage} />

            {/* Catch-all */}
            <Route component={() => <Redirect to="/search" />} />
          </IonRouterOutlet>

          <IonTabBar slot="bottom">
            <IonTabButton tab="search" href="/search">
              <IonIcon icon={searchOutline} />
              <IonLabel>Buscar</IonLabel>
            </IonTabButton>
            <IonTabButton tab="recommend" href="/recommendations">
              <IonIcon icon={bookOutline} />
              <IonLabel>Recomendado</IonLabel>
            </IonTabButton>
            <IonTabButton tab="wishlist" href="/wishlist">
              <IonIcon icon={heartOutline} />
              <IonLabel>Deseos</IonLabel>
            </IonTabButton>
            <IonTabButton tab="profile" href="/profile">
              <IonIcon icon={personOutline} />
              <IonLabel>Perfil</IonLabel>
            </IonTabButton>
          </IonTabBar>
        </IonTabs>
      </IonReactRouter>
    </IonApp>
  );
}
