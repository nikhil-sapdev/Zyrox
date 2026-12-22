export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
)

export function getAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
      ? error.code
      : ""

  switch (code) {
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email or password is not correct."
    case "auth/email-already-in-use":
      return "This email already has an account. Try to sign in."
    case "auth/weak-password":
      return "Use at least 6 characters for the password."
    case "auth/invalid-email":
      return "Enter a valid email address."
    case "auth/network-request-failed":
      return "Check your connection and try again."
    case "auth/operation-not-allowed":
      return "Email sign in is not turned on in Firebase."
    case "auth/too-many-requests":
      return "Too many tries. Wait a bit and try again."
    case "permission-denied":
      return "Firestore rules blocked this request. Check your rules."
    default:
      return "Something went wrong. Try again."
  }
}
