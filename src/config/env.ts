// src/config/env.ts
export const ENV = {
  GOOGLE_BOOKS_BASE: import.meta.env.VITE_GOOGLE_BOOKS_BASE as string,
  OPEN_LIBRARY_BASE: import.meta.env.VITE_OPEN_LIBRARY_BASE as string,
  GOOGLE_BOOKS_API_KEY: (import.meta.env.VITE_GOOGLE_BOOKS_API_KEY as string) || "",
  FIREBASE: {
    API_KEY: (import.meta.env.VITE_FIREBASE_API_KEY as string) || "",
    AUTH_DOMAIN: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string) || "",
    PROJECT_ID: (import.meta.env.VITE_FIREBASE_PROJECT_ID as string) || "",
    STORAGE_BUCKET: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string) || "",
    MESSAGING_SENDER_ID: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string) || "",
    APP_ID: (import.meta.env.VITE_FIREBASE_APP_ID as string) || "",
  },
} as const;
