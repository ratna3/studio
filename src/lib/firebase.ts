
// src/lib/firebase.ts
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, serverTimestamp, Timestamp, runTransaction } from 'firebase/firestore';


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

const DAILY_LIMIT = 5;

export async function checkAndIncrementUsage(userId: string, feature: 'imageDon' | 'aiIde' | 'musicDon'): Promise<{ success: boolean; message: string }> {
  if (!userId) {
    throw new Error('User ID is required to track usage.');
  }

  const usageDocRef = doc(db, 'usage', `${userId}_${feature}`);

  try {
    await runTransaction(db, async (transaction) => {
      const usageDoc = await transaction.get(usageDocRef);
      const today = new Date().toISOString().split('T')[0];

      if (!usageDoc.exists()) {
        transaction.set(usageDocRef, { count: 1, lastReset: today });
        return;
      }

      const data = usageDoc.data();
      if (data.lastReset !== today) {
        // New day, reset count
        transaction.set(usageDocRef, { count: 1, lastReset: today });
      } else if (data.count < DAILY_LIMIT) {
        // Within limit, increment
        transaction.update(usageDocRef, { count: data.count + 1 });
      } else {
        // Limit exceeded
        throw new Error(`Daily limit of ${DAILY_LIMIT} for ${feature} exceeded. Please try again tomorrow.`);
      }
    });
    return { success: true, message: 'Usage allowed.' };
  } catch (error: any) {
    console.error("Usage check failed:", error);
    return { success: false, message: error.message || "An unknown error occurred during usage check." };
  }
}


const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    const userDocRef = doc(db, 'users', user.uid);
    
    await runTransaction(db, async (transaction) => {
      const userDoc = await transaction.get(userDocRef);
      if (!userDoc.exists()) {
        // New user, create a document but mark profile as incomplete
        transaction.set(userDocRef, {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          createdAt: serverTimestamp(),
          profileComplete: false,
        });
      }
    });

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
