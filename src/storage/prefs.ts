import { create } from "zustand";
import { Preferences } from "@capacitor/preferences";

type Theme = "system" | "light" | "dark";

interface PrefsState {
  theme: Theme;
  setTheme: (t: Theme) => void;
  load: () => Promise<void>;
}

export const usePrefs = create<PrefsState>((set) => ({
  theme: "light",
  setTheme: (t) => {
    set({ theme: t });
    Preferences.set({ key: "theme", value: t });
    document.documentElement.dataset.theme = t;
  },
  load: async () => {
    const saved = await Preferences.get({ key: "theme" });
    const current = (saved.value as Theme) || "system";
    set({ theme: current });
    document.documentElement.dataset.theme = current;
  },
}));
