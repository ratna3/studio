// src/lib/firebase.ts
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';

const firebaseConfig = {
  projectId: "donai-q6ylp",
  appId: "1:330006105126:web:2c682790b0fb9fd46deae7",
  storageBucket: "donai-q6ylp.firebasestorage.app",
  apiKey: "AIzaSyAHOmdlJzJJ1vJ83WkMkEjjeWgCtrWHGMc",
  authDomain: "donai-q6ylp.firebaseapp.com",
  messagingSenderId: "330006105126",
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Error during Google sign-in:", error);
    return null;
  }
};

const signOutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Error signing out:", error);
  }
};

export { app, auth, signInWithGoogle, signOutUser };
