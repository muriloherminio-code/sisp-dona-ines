import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCes6KaBB2gcbmfyUeqvCbQkwHRRXdXxRw",
  authDomain: "sisp-dona-ines-71be7.firebaseapp.com",
  projectId: "sisp-dona-ines-71be7",
  storageBucket: "sisp-dona-ines-71be7.firebasestorage.app",
  messagingSenderId: "665603202756",
  appId: "1:665603202756:web:001e8bad49139db58ab391"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
