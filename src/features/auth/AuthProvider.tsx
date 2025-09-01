import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  signOut,
  User,
} from "firebase/auth";
import { auth } from "../../lib/firebase/app";

type AuthCtx = {
  user: User | null;
  loading: boolean;
  signInGoogle: () => Promise<void>;
  logout: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({
  user: null,
  loading: true,
  signInGoogle: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Intenta resolver resultado si venimos de redirect (si no hay, no pasa nada)
  useEffect(() => {
    getRedirectResult(auth).catch(() => {});
  }, []);

  // Suscripción a cambios de sesión
  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
  }, []);

  function parseFirebaseError(err: unknown): { code: string; message: string } {
    if (typeof err === "object" && err !== null) {
      const maybe = err as { code?: unknown; message?: unknown };
      return {
        code: typeof maybe.code === "string" ? maybe.code : "",
        message: typeof maybe.message === "string" ? maybe.message : "",
      };
    }
    return { code: "", message: "" };
  }

  async function signInGoogle() {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      const { code, message } = parseFirebaseError(e);
      const popupIssue =
        code === "auth/popup-blocked" ||
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request" ||
        message.includes("Cross-Origin-Opener-Policy") ||
        message.includes("blocked");

      if (popupIssue) {
        await signInWithRedirect(auth, provider);
        return;
      }
      throw e;
    }
  }

  async function logout() {
    await signOut(auth);
  }

  return (
    <Ctx.Provider value={{ user, loading, signInGoogle, logout }}>
      {children}
    </Ctx.Provider>
  );
}

// (warning opcional) Si tu linter marca react-refresh/only-export-components,
// puedes silenciar la siguiente línea con el comentario de abajo.
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(Ctx);