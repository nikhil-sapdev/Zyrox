import { useState } from "react"
import { CloudIcon, LogInIcon, LogOutIcon, PencilIcon } from "lucide-react"
import { toast } from "sonner"

import { ProfileDialog } from "@/components/profile-dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { getInitials, useFinance } from "@/lib/finance"

const SYNC_LABELS = {
  "signed-out": "Off",
  syncing: "Syncing…",
  synced: "Synced",
  error: "Sync error",
} as const

export function Profile({ onSignIn }: { onSignIn: () => void }) {
  const { profile, cloudUser, cloudStatus, signOut } = useFinance()
  const [profileOpen, setProfileOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const handleSignOut = async () => {
    setBusy(true)
    try {
      await signOut()
      toast.success("Signed out", {
        description: "Your data stays in this browser.",
      })
    } catch {
      toast.error("Could not sign out", {
        description: "Check your connection and try again.",
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
          Account
        </p>
        <h1 className="font-heading text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl">
          Profile
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Your details and cloud sync.
        </p>
      </section>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="gap-0 overflow-hidden pt-0 lg:col-span-7 [--card-spacing:--spacing(5)]">
          <div className="relative h-24 overflow-hidden bg-primary">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-10 size-56 rounded-full border border-primary-foreground/10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 right-2 size-48 rounded-full border border-primary-foreground/10"
            />
            <span className="absolute right-5 bottom-4 font-heading text-2xl leading-none font-semibold tracking-tight text-primary-foreground/85">
              Zyrox
            </span>
          </div>
          <CardContent className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <Avatar className="-mt-16 size-20 ring-4 ring-card">
                {profile.photo ? (
                  <AvatarImage src={profile.photo} alt={profile.name} />
                ) : null}
                <AvatarFallback className="bg-primary font-heading text-3xl font-semibold text-primary-foreground">
                  {getInitials(profile.name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-col gap-0.5 pb-1">
                <p className="truncate font-heading text-2xl leading-tight font-semibold tracking-tight">
                  {profile.name || "Your profile"}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {profile.email || "No email set"}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => setProfileOpen(true)}
              className="w-fit self-start rounded-xl sm:self-end"
            >
              <PencilIcon data-icon="inline-start" />
              Edit profile
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 [--card-spacing:--spacing(5)]">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                  <CloudIcon className="size-5" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-0.5">
                  <CardTitle>Cloud sync</CardTitle>
                  <CardDescription>Firebase</CardDescription>
                </div>
              </div>
              <Badge variant="outline">{SYNC_LABELS[cloudStatus]}</Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {cloudUser ? (
              <>
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-muted-foreground">Signed in as</p>
                  <p className="truncate text-sm font-medium">
                    {cloudUser.email || "No email"}
                  </p>
                </div>
                <Separator />
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Your accounts, activity, and categories save to your cloud
                  account. Changes sync across your devices.
                </p>
                <Button
                  variant="outline"
                  onClick={() => void handleSignOut()}
                  disabled={busy}
                  className="w-fit rounded-xl"
                >
                  <LogOutIcon data-icon="inline-start" />
                  Logout
                </Button>
              </>
            ) : (
              <>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Sign in to back up your data and sync it across devices. Your
                  data stays in this browser until you sign in.
                </p>
                <Button
                  onClick={onSignIn}
                  className="w-fit rounded-xl"
                >
                  <LogInIcon data-icon="inline-start" />
                  Sign in
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />
    </div>
  )
}
