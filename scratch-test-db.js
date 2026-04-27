import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBmEVBsTUCUqUfiWLySwgmXV8CoBw7n-x0",
  projectId: "smart-resource-allocation-8daae",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function test() {
  console.log("Testing Firestore connection...");
  try {
    const docRef = doc(db, 'test/test');
    
    // We will just try to read it. If it fails with permission denied, database exists.
    // If it hangs or throws "not found", we know the state.
    const snap = await Promise.race([
      getDoc(docRef),
      new Promise((_, r) => setTimeout(() => r(new Error("Timeout after 5s")), 5000))
    ]);
    console.log("Result:", snap.exists());
  } catch (e) {
    console.error("Error:", e.message);
  }
  process.exit(0);
}

test();
