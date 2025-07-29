// src/lib/firebase.ts
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, serverTimestamp, Timestamp } from 'firebase/firestore';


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
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;

    // Check if user profile exists
    const userDocRef = doc(db, 'users', user.uid);
    const userDocSnap = await getDoc(userDocRef);

    if (!userDocSnap.exists()) {
      // New user, create a document but mark profile as incomplete
      await setDoc(userDocRef, {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        createdAt: serverTimestamp(),
        profileComplete: false,
      });
    }

    return user;
  } catch (error) {
    console.error("Error during Google sign-in:", error);
    return null;
  }
};

const completeUserProfile = async (uid: string, data: { fullName: string; dateOfBirth: Date }) => {
  const userDocRef = doc(db, 'users', uid);
  try {
    await setDoc(userDocRef, {
      fullName: data.fullName,
      dateOfBirth: Timestamp.fromDate(data.dateOfBirth),
      profileComplete: true,
    }, { merge: true });
    return true;
  } catch (error) {
    console.error("Error completing user profile:", error);
    return false;
  }
}

const getUserProfile = async (uid: string) => {
  const userDocRef = doc(db, 'users', uid);
  const userDocSnap = await getDoc(userDocRef);
  if (userDocSnap.exists()) {
    return userDocSnap.data();
  }
  return null;
};


const signOutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Error signing out:", error);
  }
};

export { app, auth, db, signInWithGoogle, signOutUser, completeUserProfile, getUserProfile };
