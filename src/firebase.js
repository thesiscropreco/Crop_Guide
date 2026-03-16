
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";
import { getDatabase } from "firebase/database"; 


const firebaseConfig = {
  apiKey: "AIzaSyAipDXeV7Kx2PW8SXPKKKzuIz1Edt_wvTI",
  authDomain: "farmtech-v2.firebaseapp.com",
  databaseURL: "https://farmtech-v2-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "farmtech-v2",
  storageBucket: "farmtech-v2.firebasestorage.app",
  messagingSenderId: "994647569975",
  appId: "1:994647569975:web:958c23b2e3dd6611a0b1b2",
  measurementId: "G-F0LGFW5T92"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const realtimeDB = getDatabase(app); 

