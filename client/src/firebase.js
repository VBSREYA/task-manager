import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBCMfC-2P05sx1jiCwuueAYjVM1TPvQS6c",
  authDomain: "authentication-15e41.firebaseapp.com",
  projectId: "authentication-15e41",
  storageBucket: "authentication-15e41.firebasestorage.app",
  messagingSenderId: "284893903855",
  appId: "1:284893903855:web:bc99feca5f268add5fd41a"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);