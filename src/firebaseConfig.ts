// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyA-Qvu-Vswyoas0hZu_6Qg1Cp8HZLeoJsU",
  authDomain: "prajasetu-4e3c9.firebaseapp.com",
  projectId: "prajasetu-4e3c9",
  storageBucket: "prajasetu-4e3c9.firebasestorage.app",
  messagingSenderId: "732936142329",
  appId: "1:732936142329:web:4cd99ee978f0eabd8e9128",
  measurementId: "G-V7WC58KDJ8"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth=getAuth(app);