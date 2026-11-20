
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";
import { getDatabase } from "firebase/database"; 


const firebaseConfig = {
  apiKey: "AIzaSyBxDYKQf_TD6GIXi-YlXyGq_BuAxFbc9Oo",
  authDomain: "cropguide-ab132.firebaseapp.com",
  databaseURL: "https://cropguide-ab132-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "cropguide-ab132",
  storageBucket: "cropguide-ab132.firebasestorage.app",
  messagingSenderId: "80256190604",
  appId: "1:80256190604:web:a2f2b675630be8f01a53a9",
  measurementId: "G-QLS9NS7K24"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const realtimeDB = getDatabase(app); 
