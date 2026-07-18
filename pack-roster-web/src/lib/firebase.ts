import { initializeApp, getApp, getApps, FirebaseApp } from "firebase/app";
import { 
  getAuth, 
  signInAnonymously, 
  Auth 
} from "firebase/auth";
import { 
  getFirestore, 
  collection, 
  doc, 
  onSnapshot, 
  setDoc, 
  deleteDoc, 
  getDocFromServer,
  Firestore,
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";
import { Dog, KennelStatus } from "../types";
import firebaseConfig from "../firebase-applet-config.json";

// Operation types for error reporting as requested by skill
export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
  };
}

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;
let isFirebaseActive = false;

// Check if firebase config is a real one or placeholder
const isRealConfig = firebaseConfig && 
  firebaseConfig.apiKey && 
  firebaseConfig.apiKey !== "PLACEHOLDER_API_KEY" &&
  !firebaseConfig.apiKey.includes("MY_GEMINI_API_KEY");

if (isRealConfig) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = getFirestore(app);
    auth = getAuth(app);
    isFirebaseActive = true;

    // Sign in anonymously silently as requested
    signInAnonymously(auth).catch((err) => {
      console.warn("Firebase Anonymous Auth failed, operating in offline/local storage sync mode:", err);
      isFirebaseActive = false;
    });

    // Verify Firestore connection as requested by skill
    const testConnection = async () => {
      if (!db) return;
      try {
        await getDocFromServer(doc(db, "test", "connection"));
      } catch (error) {
        if (error instanceof Error && error.message.includes("client is offline")) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();
  } catch (error) {
    console.error("Failed to initialize Firebase with custom config, falling back to local simulation:", error);
    isFirebaseActive = false;
  }
}

// Error handling helper required by Firebase Integration Skill
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
      tenantId: auth?.currentUser?.tenantId || null,
    },
    operationType,
    path
  };
  console.error("Firestore Error Context: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Memory & Local Storage Sync Fallback (Simulates multi-tab real-time update in browser preview)
const LOCAL_STORAGE_KEY = "pack_roster_dogs";

// Initial seeding of some cute placeholder dogs for the staff tool if empty
const DEFAULT_DOGS: Dog[] = [
  {
    id: "dog_1",
    name: "Barnaby",
    photoUrl: "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=200",
    kennel: "Building A1"
  },
  {
    id: "dog_2",
    name: "Max",
    photoUrl: "https://images.unsplash.com/photo-1583511655826-05700d52f4d9?auto=format&fit=crop&q=80&w=200",
    kennel: "Building A3"
  },
  {
    id: "dog_3",
    name: "Luna",
    photoUrl: "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&q=80&w=200",
    kennel: "Building B4"
  },
  {
    id: "dog_4",
    name: "Rusty",
    photoUrl: "https://images.unsplash.com/photo-1531804055935-76f44d7c3621?auto=format&fit=crop&q=80&w=200",
    kennel: "Building B6"
  },
  {
    id: "dog_5",
    name: "Bella",
    photoUrl: "https://images.unsplash.com/photo-1503256207526-0d5d80fa2f47?auto=format&fit=crop&q=80&w=200",
    kennel: "Not currently boarding"
  },
  {
    id: "dog_6",
    name: "Winston",
    photoUrl: "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&q=80&w=200",
    kennel: "Building A2"
  },
  {
    id: "dog_7",
    name: "Sadie",
    photoUrl: "https://images.unsplash.com/photo-1505628346881-b72b27e84530?auto=format&fit=crop&q=80&w=200",
    kennel: "Not currently boarding"
  }
];

function getLocalDogs(): Dog[] {
  const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_DOGS));
    return DEFAULT_DOGS;
  }
  try {
    return JSON.parse(stored);
  } catch (e) {
    return DEFAULT_DOGS;
  }
}

function saveLocalDogs(dogs: Dog[]) {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(dogs));
  // Dispatch dynamic storage event to notify other components/tabs
  window.dispatchEvent(new Event("storage_dogs_updated"));
}

// Expose whether Firebase is active
export function isFirebaseConfigured(): boolean {
  return isFirebaseActive;
}

// REALTIME SUBSCRIPTION
export function subscribeToDogs(callback: (dogs: Dog[]) => void, onError?: (err: any) => void): () => void {
  if (isFirebaseActive && db) {
    const dogsCollectionRef = collection(db, "dogs");
    return onSnapshot(
      dogsCollectionRef,
      (snapshot) => {
        const dogsList: Dog[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          dogsList.push({
            id: doc.id,
            name: data.name || "",
            photoUrl: data.photoUrl || "",
            kennel: data.kennel || "Not currently boarding"
          });
        });
        callback(dogsList);
      },
      (error) => {
        if (onError) {
          onError(error);
        }
        handleFirestoreError(error, OperationType.GET, "dogs");
      }
    );
  } else {
    // Local storage simulation listener
    const updateHandler = () => {
      callback(getLocalDogs());
    };

    window.addEventListener("storage_dogs_updated", updateHandler);
    window.addEventListener("storage", updateHandler); // sync multi-tab
    
    // Initial emission
    updateHandler();

    // Return unsubscribe function
    return () => {
      window.removeEventListener("storage_dogs_updated", updateHandler);
      window.removeEventListener("storage", updateHandler);
    };
  }
}

// SAVE DOG
export async function saveDog(dog: Omit<Dog, "id"> & { id?: string }): Promise<string> {
  const finalId = dog.id || `dog_${Date.now()}`;
  const dogPayload = {
    name: dog.name,
    photoUrl: dog.photoUrl,
    kennel: dog.kennel
  };

  if (isFirebaseActive && db) {
    const path = `dogs/${finalId}`;
    try {
      const docRef = doc(db, "dogs", finalId);
      await setDoc(docRef, dogPayload);
      return finalId;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  } else {
    // Local storage simulation
    const dogs = getLocalDogs();
    if (dog.id) {
      // update
      const index = dogs.findIndex(d => d.id === dog.id);
      if (index !== -1) {
        dogs[index] = { ...dogs[index], ...dogPayload };
      } else {
        dogs.push({ id: finalId, ...dogPayload });
      }
    } else {
      // create
      dogs.push({ id: finalId, ...dogPayload });
    }
    saveLocalDogs(dogs);
    return finalId;
  }
}

// DELETE DOG
export async function deleteDogById(dogId: string): Promise<void> {
  if (isFirebaseActive && db) {
    const path = `dogs/${dogId}`;
    try {
      const docRef = doc(db, "dogs", dogId);
      await deleteDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  } else {
    // Local storage simulation
    const dogs = getLocalDogs();
    const filtered = dogs.filter(d => d.id !== dogId);
    saveLocalDogs(filtered);
  }
}

// Save a custom Firebase Config supplied by the user at runtime if they want
export function updateFirebaseConfigAtRuntime(config: typeof firebaseConfig): void {
  localStorage.setItem("runtime_firebase_config", JSON.stringify(config));
  window.location.reload();
}
