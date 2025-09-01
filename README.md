#!/usr/bin/env bash

echo "📚 Configurando proyecto Libros App..."

# ==============================
# 1) Instalar dependencias
# ==============================
echo "📦 Instalando dependencias base..."
npm install

# Si faltan axios/react-query
npm install axios @tanstack/react-query

# ==============================
# 2) Crear archivo .env
# ==============================
echo "📝 Creando archivo .env..."
cat > .env << 'EOF'
# 🔑 Firebase
VITE_FIREBASE_API_KEY=TU_API_KEY
VITE_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=tu-proyecto
VITE_FIREBASE_STORAGE_BUCKET=tu-proyecto.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=#########
VITE_FIREBASE_APP_ID=1:#########:web:##############

# 📚 APIs
VITE_OPEN_LIBRARY_BASE=https://openlibrary.org
VITE_GOOGLE_BOOKS_BASE=https://www.googleapis.com/books/v1
# VITE_GOOGLE_BOOKS_API_KEY=TU_GOOGLE_KEY   # opcional
EOF

echo "✅ Archivo .env creado. Edítalo y pon tus claves de Firebase y Google."

# ==============================
# 3) Firebase configuración
# ==============================
echo "🔥 Configurando Firebase..."
if ! command -v firebase &> /dev/null
then
  echo "⚠️ Firebase CLI no encontrado. Instálalo con: npm install -g firebase-tools"
else
  firebase login
  firebase init firestore
  firebase use --add
fi

# ==============================
# 4) Reglas Firestore
# ==============================
echo "📜 Escribiendo reglas de Firestore..."
cat > firestore.rules << 'EOF'

//desde aqui
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /books_cache/{bookId} {
      allow read;
      allow write: if false;
    }

    match /recommendations/{userId} {
      allow read: if request.auth != null && request.auth.uid == userId;
      allow write: if false;
    }

    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      match /{sub=**}/{docId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }

    match /{document=**} { allow read, write: if false; }
  }
}
//hasta aqui
EOF

echo "✅ Reglas escritas. Sube con: firebase deploy --only firestore:rules"

# ==============================
# 5) Scripts npm
# ==============================
echo "⚙️ Agregando scripts npm..."
npm pkg set scripts.dev="vite"
npm pkg set scripts.build="vite build"
npm pkg set scripts.preview="vite preview"

# ==============================
# 6) Mensaje final
# ==============================
echo ""
echo "🎉 Proyecto configurado."
echo "Pasos siguientes:"
echo "1) Edita el archivo .env con tus claves reales."
echo "2) Ejecuta: npm run dev   (para correr en http://localhost:5173)"
echo "3) Ejecuta: npm run build (para compilar)"
echo "4) Ejecuta: npm run preview (para probar el build)"
