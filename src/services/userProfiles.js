import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      window.setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    }),
  ]);
}

export async function getUserProfile(user) {
  const docRef = doc(db, 'users', user.uid);
  const docSnap = await withTimeout(getDoc(docRef), 8000, 'SDK profile read');
  return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
}

export async function saveUserProfile(user, profile) {
  const docRef = doc(db, 'users', user.uid);
  const profileWithDate = {
    ...profile,
    createdAt: profile.createdAt || new Date(),
  };
  await withTimeout(setDoc(docRef, profileWithDate), 8000, 'SDK profile write');
  return { id: user.uid, ...profileWithDate };
}
