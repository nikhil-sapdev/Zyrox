import { initializeApp, type FirebaseApp } from "firebase/app"
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from "firebase/auth"
import {
  doc,
  getDoc,
  getFirestore,
  serverTimestamp,
  setDoc,
  type Firestore,
} from "firebase/firestore"

import { firebaseConfig, isFirebaseConfigured } from "./firebase-config"

export interface CloudUser {
  uid: string
  email: string
}

let authInstance: Auth | null = null
let dbInstance: Firestore | null = null

function getServices() {
  if (!isFirebaseConfigured) {
    throw new Error("Cloud sync is not configured.")
  }
  if (!authInstance || !dbInstance) {
    const app: FirebaseApp = initializeApp(firebaseConfig)
    authInstance = getAuth(app)
    dbInstance = getFirestore(app)
  }
  return { auth: authInstance, db: dbInstance }
}

function toCloudUser(user: User | null): CloudUser | null {
  if (!user) {
    return null
  }
  return { uid: user.uid, email: user.email ?? "" }
}

export function watchAuth(
  callback: (user: CloudUser | null) => void
): () => void {
  if (!isFirebaseConfigured) {
    callback(null)
    return () => undefined
  }
  const { auth } = getServices()
  return onAuthStateChanged(auth, (user) => callback(toCloudUser(user)))
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<CloudUser> {
  const { auth } = getServices()
  const result = await signInWithEmailAndPassword(auth, email, password)
  return toCloudUser(result.user) as CloudUser
}

export async function signUpWithEmail(
  email: string,
  password: string,
  name: string
): Promise<CloudUser> {
  const { auth } = getServices()
  const result = await createUserWithEmailAndPassword(auth, email, password)
  if (name) {
    await updateProfile(result.user, { displayName: name })
  }
  return toCloudUser(result.user) as CloudUser
}

export async function signOutCloud(): Promise<void> {
  const { auth } = getServices()
  await signOut(auth)
}

export async function loadCloudState(uid: string): Promise<unknown | null> {
  const { db } = getServices()
  const snapshot = await getDoc(doc(db, "users", uid))
  if (!snapshot.exists()) {
    return null
  }
  const data = snapshot.data()
  return data.data ?? null
}

export async function saveCloudState(
  uid: string,
  state: unknown
): Promise<void> {
  const { db } = getServices()
  // Firestore does not accept undefined values, so drop them with JSON.
  const clean = JSON.parse(JSON.stringify(state)) as unknown
  await setDoc(doc(db, "users", uid), {
    data: clean,
    updatedAt: serverTimestamp(),
  })
}
