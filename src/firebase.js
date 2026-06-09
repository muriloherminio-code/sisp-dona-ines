import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️  PREENCHA COM AS SUAS CONFIGURAÇÕES DO FIREBASE
//     Veja o passo a passo no arquivo CONFIGURACAO.md
// ─────────────────────────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey:            "AIzaSyCes6KaBB2gcbmfyUeqvCbQkwHRRXdXxRw",
  authDomain:        "sisp-dona-ines-71be7.firebaseapp.com",
  projectId:         "Csisp-dona-ines-71be7",
  storageBucket:     "sisp-dona-ines-71be7.firebasestorage.app",
  messagingSenderId: "665603202756",
  appId:             "1:665603202756:web:001e8bad49139db58ab391",
};
// ─────────────────────────────────────────────────────────────────────────────

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
