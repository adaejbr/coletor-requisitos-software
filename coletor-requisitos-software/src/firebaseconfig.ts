import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCzqtpsYoztkAO1uxPrwwRGZchT0SjZpyc",
  authDomain: "requisitos-software-ada.firebaseapp.com",
  projectId: "requisitos-software-ada",
  storageBucket: "requisitos-software-ada.firebasestorage.app",
  messagingSenderId: "375521468451",
  appId: "1:375521468451:web:7b472c345dce30a62bd196"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;