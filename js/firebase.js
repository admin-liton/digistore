import { initializeApp }
from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import { getAuth }
from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import { getFirestore }
from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// FIREBASE CONFIG
const firebaseConfig = {
  apiKey: "AIzaSyCjktwsGeLz3h6qhP-rTZXYkkUPAaHqnHU",
  authDomain: "dijistore-72867.firebaseapp.com",
  projectId: "dijistore-72867",
  storageBucket: "dijistore-72867.firebasestorage.app",
  messagingSenderId: "291791706903",
  appId: "1:291791706903:web:1d85473a351766e1623552",
  measurementId: "G-QDYDZ3Q34J"
};


// INIT
const app = initializeApp(firebaseConfig);

// EXPORTS
export const auth = getAuth(app);

export const db = getFirestore(app);