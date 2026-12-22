import { useState, type FormEvent } from "react"
import { ArrowLeftIcon, LogInIcon, UserPlusIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"
import {
  getAuthErrorMessage,
  isFirebaseConfigured,
} from "@/lib/firebase-config"
import { useFinance } from "@/lib/finance"

const ENV_VARS = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_STORAGE_BUCKET",
  "VITE_FIREBASE_MESSAGING_SENDER_ID",
  "VITE_FIREBASE_APP_ID",
]

type Mode = "sign-in" | "sign-up"

export function SignIn({
  onBack,
  onDone,
}: {
  onBack: () => void
  onDone: () => void
}) {
  const { signIn, signUp } = useFinance()
  const [mode, setMode] = useState<Mode>("sign-in")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const handleModeChange = (value: string[]) => {
    const next = value[0]
    if (next === "sign-in" || next === "sign-up") {
      setMode(next)
      setError("")
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const cleanEmail = email.trim()

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Enter a valid email address.")
      return
    }
    if (mode === "sign-up" && !name.trim()) {
      setError("Enter your name.")
      return
    }
    if (password.length < 6) {
      setError("Use at least 6 characters for the password.")
      return
    }

    setError("")
    setBusy(true)
    try {
      if (mode === "sign-up") {
        await signUp(cleanEmail, password, name.trim())
        toast.success("Account created", {
          description: "Your data now syncs to the cloud.",
        })
      } else {
        await signIn(cleanEmail, password)
        toast.success("Signed in", {
          description: "Cloud sync is on.",
        })
      }
      onDone()
    } catch (err) {
      setError(getAuthErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onBack}
          className="flex w-fit items-center gap-1.5 text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
          Back to profile
        </button>
        <h1 className="font-heading text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl">
          Sign in
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Sync your Zyrox data with a cloud account.
        </p>
      </section>

      {!isFirebaseConfigured ? (
        <Card className="max-w-xl [--card-spacing:--spacing(5)]">
          <CardHeader>
            <CardTitle>Cloud sync is not set up yet</CardTitle>
            <CardDescription>
              Add your Firebase web settings to turn on sign in.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 text-sm">
            <p className="leading-relaxed text-muted-foreground">
              Create a Firebase project, turn on Email/Password sign in, and
              create a Firestore database. Then set these values in your
              environment before the build:
            </p>
            <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs leading-relaxed">
              {ENV_VARS.map((name) => `${name}=...`).join("\n")}
            </pre>
            <p className="leading-relaxed text-muted-foreground">
              On GitHub Pages, add them as repository variables with the same
              names. Then run the deploy workflow again.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="max-w-md [--card-spacing:--spacing(5)]">
          <CardHeader>
            <CardTitle>
              {mode === "sign-in" ? "Welcome back" : "Create your account"}
            </CardTitle>
            <CardDescription>
              {mode === "sign-in"
                ? "Sign in with your email and password."
                : "Use your email and a password of 6 or more characters."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-col gap-5"
            >
              <ToggleGroup
                value={[mode]}
                onValueChange={handleModeChange}
                spacing={1}
                disabled={busy}
                aria-label="Account action"
                className="grid w-full grid-cols-2 rounded-xl bg-muted/70 p-1"
              >
                <ToggleGroupItem
                  value="sign-in"
                  className="h-9 rounded-lg text-xs text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
                >
                  <LogInIcon />
                  Sign in
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="sign-up"
                  className="h-9 rounded-lg text-xs text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
                >
                  <UserPlusIcon />
                  Sign up
                </ToggleGroupItem>
              </ToggleGroup>

              <FieldGroup>
                {mode === "sign-up" && (
                  <Field>
                    <FieldLabel htmlFor="auth-name">Name</FieldLabel>
                    <Input
                      id="auth-name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      autoComplete="name"
                    />
                  </Field>
                )}

                <Field>
                  <FieldLabel htmlFor="auth-email">Email</FieldLabel>
                  <Input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                  />
                </Field>

                <Field data-invalid={Boolean(error)}>
                  <FieldLabel htmlFor="auth-password">Password</FieldLabel>
                  <Input
                    id="auth-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete={
                      mode === "sign-up" ? "new-password" : "current-password"
                    }
                    aria-invalid={error ? true : undefined}
                  />
                </Field>
              </FieldGroup>

              {error && <FieldError>{error}</FieldError>}

              <p className="text-xs leading-relaxed text-muted-foreground">
                When you sign in, the data saved in your cloud account replaces
                the data in this browser.
              </p>

              <Button type="submit" disabled={busy} className="rounded-xl">
                {mode === "sign-in" ? (
                  <LogInIcon data-icon="inline-start" />
                ) : (
                  <UserPlusIcon data-icon="inline-start" />
                )}
                {busy
                  ? "Please wait…"
                  : mode === "sign-in"
                    ? "Sign in"
                    : "Create account"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
