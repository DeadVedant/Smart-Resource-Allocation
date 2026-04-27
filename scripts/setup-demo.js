import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore/lite';
import fs from 'fs';

// Read .env file to get VITE_FIREBASE_CONFIG
const envContent = fs.readFileSync('.env', 'utf-8');
const configLine = envContent.split('\n').find(line => line.startsWith('VITE_FIREBASE_CONFIG='));
const firebaseConfig = JSON.parse(configLine.replace('VITE_FIREBASE_CONFIG=', ''));

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const demoUsers = [
  {
    email: 'demo-admin@test.com',
    password: 'password123',
    profile: {
      name: 'Demo Admin',
      role: 'admin',
      email: 'demo-admin@test.com',
      createdAt: new Date(),
    }
  },
  {
    email: 'demo-ngo@test.com',
    password: 'password123',
    profile: {
      name: 'Demo NGO (Relief Foundation)',
      role: 'ngo',
      email: 'demo-ngo@test.com',
      createdAt: new Date(),
    }
  },
  {
    email: 'demo-vol@test.com',
    password: 'password123',
    profile: {
      name: 'Demo Volunteer',
      role: 'volunteer',
      email: 'demo-vol@test.com',
      skills: ['medical', 'logistics', 'teaching'],
      location: 'Nashik',
      availability: true,
      completedTasks: 5,
      impactHours: 24,
      createdAt: new Date(),
    }
  }
];

async function setup() {
  console.log('Starting Demo Setup...');
  
  for (const userData of demoUsers) {
    try {
      let user;
      try {
        console.log(`Creating user: ${userData.email}...`);
        const cred = await createUserWithEmailAndPassword(auth, userData.email, userData.password);
        user = cred.user;
      } catch (err) {
        if (err.code === 'auth/email-already-in-use') {
          console.log(`User ${userData.email} already exists. Signing in...`);
          const cred = await signInWithEmailAndPassword(auth, userData.email, userData.password);
          user = cred.user;
        } else {
          throw err;
        }
      }
      
      console.log(`Setting up Firestore profile for ${userData.email} (${user.uid})...`);
      const docRef = doc(db, 'users', user.uid);
      await setDoc(docRef, userData.profile);
      console.log(`✅ Success for ${userData.email}`);
      
    } catch (error) {
      console.error(`❌ Failed for ${userData.email}:`, error.message);
    }
  }
  
  console.log('Demo setup completed!');
  process.exit(0);
}

setup();
