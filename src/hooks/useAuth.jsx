import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import { getUserProfile } from '../services/userProfiles';

const AuthContext = createContext(null);
const PROFILE_CACHE_KEY = 'cached-user-profile';

function readCachedProfile(uid) {
  try {
    const raw = window.localStorage.getItem(PROFILE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.id === uid ? parsed : null;
  } catch {
    return null;
  }
}

function writeCachedProfile(profile) {
  try {
    window.localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profile));
  } catch {}
}

function clearCachedProfile() {
  try {
    window.localStorage.removeItem(PROFILE_CACHE_KEY);
  } catch {}
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (!firebaseUser) {
        setUserProfile(null);
        clearCachedProfile();
        setLoading(false);
        return;
      }

      const cachedProfile = readCachedProfile(firebaseUser.uid);
      if (cachedProfile) {
        setUserProfile(cachedProfile);
      }

      try {
        const profile = await getUserProfile(firebaseUser);
        
        if (profile?.status === 'banned') {
          clearCachedProfile();
          await signOut(auth);
          setUserProfile(null);
          setLoading(false);
          return;
        }

        if (profile) {
          setUserProfile(profile);
          writeCachedProfile(profile);
        } else {
          setUserProfile(null);
          clearCachedProfile();
        }
      } catch (error) {
        console.error('Error fetching user profile:', error);
        if (!cachedProfile) {
          setUserProfile(null);
        }
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const logout = async () => {
    clearCachedProfile();
    await signOut(auth);
  };

  const refreshProfile = async () => {
    if (!user) return null;
    try {
      const profile = await getUserProfile(user);
      
      if (profile?.status === 'banned') {
        clearCachedProfile();
        await signOut(auth);
        setUserProfile(null);
        return null;
      }

      if (profile) {
        setUserProfile(profile);
        writeCachedProfile(profile);
        return profile;
      }
      setUserProfile(null);
      clearCachedProfile();
      return null;
    } catch (error) {
      console.error('Error refreshing profile:', error);
      return null;
    }
  };

  return (
    <AuthContext.Provider value={{ user, userProfile, loading, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
