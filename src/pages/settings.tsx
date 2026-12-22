import { useRef, useState, type ChangeEvent } from "react"
import {
  CircleCheckIcon,
  DownloadIcon,
  MonitorIcon,
  MoonIcon,
  PencilIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  SunIcon,
  Trash2Icon,
  UploadIcon,
  WifiIcon,
  WifiOffIcon,
} from "lucide-react"
import { toast } from "sonner"

import { BrandMark } from "@/components/brand-mark"
import { ProfileDialog } from "@/components/profile-dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"
import { useTheme } from "@/components/theme-provider"
import { useOnlineStatus, usePwaInstall } from "@/hooks/use-pwa"
import {
  CURRENCY_CODES,
  CURRENCY_ITEMS,
  getInitials,
  toDateKey,
  useFinance,
  type CurrencyCode,
} from "@/lib/finance"

const INSTALL_STEPS = [
  {
    title: "iPhone or iPad",
    body: "Open Zyrox in Safari. Tap Share, then choose Add to Home Screen.",
  },
  {
    title: "Android",
    body: "Open Zyrox in Chrome. Tap the three-dot menu, then choose Install app or Add to Home screen.",
  },
  {
    title: "Computer",
    body: "Look for the install icon in the address bar. Or open your browser menu and choose Install Zyrox.",
  },
]

export function Settings() {
  const {
    profile,
    preferences,
    accounts,
    transactions,
    recurringPayments,
    categories,
    updatePreferences,
    resetData,
    resetAllData,
    importData,
  } = useFinance()
  const { theme, setTheme } = useTheme()
  const { canInstall, isInstalled, promptInstall } = usePwaInstall()
  const isOnline = useOnlineStatus()
  const importInputRef = useRef<HTMLInputElement>(null)

  const [profileOpen, setProfileOpen] = useState(false)
  const [installHelpOpen, setInstallHelpOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetAllOpen, setResetAllOpen] = useState(false)

  const handleThemeChange = (value: string[]) => {
    const next = value[0]
    if (next === "light" || next === "dark" || next === "system") {
      setTheme(next)
    }
  }

  const handleInstall = async () => {
    const outcome = await promptInstall()
    if (outcome === "accepted") {
      toast.success("Zyrox is installing", {
        description: "Look for it on your home screen.",
      })
    } else if (outcome === "unavailable") {
      setInstallHelpOpen(true)
    }
  }

  const handleReset = () => {
    resetData()
    setTheme("light")
    toast.success("Demo data restored")
    setResetOpen(false)
  }

  const handleResetAll = () => {
    resetAllData()
    toast.success("All data cleared", {
      description: "You can start fresh now.",
    })
    setResetAllOpen(false)
  }

  const handleExport = () => {
    const payload = JSON.stringify(
      {
        accounts,
        transactions,
        recurringPayments,
        categories,
        profile,
        preferences,
      },
      null,
      2
    )
    const blob = new Blob([payload], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `zyrox-backup-${toDateKey(new Date())}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    toast.success("Data exported", {
      description: "Your backup file was downloaded.",
    })
  }

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) {
      return
    }

    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (importData(parsed)) {
        toast.success("Data imported", {
          description: `${file.name} replaced your current data.`,
        })
      } else {
        toast.error("Import failed", {
          description: "This file is not a valid Zyrox backup.",
        })
      }
    } catch {
      toast.error("Import failed", {
        description: "This file is not a valid Zyrox backup.",
      })
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
          Preferences
        </p>
        <h1 className="font-heading text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl">
          Settings
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Make Zyrox feel like yours.
        </p>
      </section>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <Card className="gap-0 overflow-hidden pt-0 [--card-spacing:--spacing(5)]">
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
                  <AvatarFallback className="bg-primary font-heading text-3xl font-semibold text-primary-foreground">
                    {getInitials(profile.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col gap-0.5 pb-1">
                  <p className="truncate font-heading text-2xl leading-tight font-semibold tracking-tight">
                    {profile.name}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {profile.email}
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

          <Card className="[--card-spacing:--spacing(5)]">
            <CardHeader>
              <CardTitle>Preferences</CardTitle>
              <CardDescription>
                Choose how Zyrox looks and what it shows you.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <div className="flex flex-col gap-0.5">
                  <span
                    id="appearance-label"
                    className="text-sm leading-none font-medium"
                  >
                    Appearance
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Pick a light or dark look.
                  </span>
                </div>
                <ToggleGroup
                  value={[theme]}
                  onValueChange={handleThemeChange}
                  spacing={1}
                  aria-labelledby="appearance-label"
                  className="grid w-full grid-cols-3 rounded-xl bg-muted/70 p-1"
                >
                  <ToggleGroupItem
                    value="light"
                    className="h-9 rounded-lg text-xs text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
                  >
                    <SunIcon />
                    Light
                  </ToggleGroupItem>
                  <ToggleGroupItem
                    value="dark"
                    className="h-9 rounded-lg text-xs text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
                  >
                    <MoonIcon />
                    Dark
                  </ToggleGroupItem>
                  <ToggleGroupItem
                    value="system"
                    className="h-9 rounded-lg text-xs text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
                  >
                    <MonitorIcon />
                    System
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>

              <Separator />

              <FieldGroup className="gap-5">
                <Field orientation="responsive">
                  <FieldContent>
                    <FieldLabel htmlFor="currency">Display currency</FieldLabel>
                    <FieldDescription>
                      Balances convert from USD with sample rates.
                    </FieldDescription>
                  </FieldContent>
                  <Select
                    items={CURRENCY_ITEMS}
                    value={preferences.currency}
                    onValueChange={(value) => {
                      if (
                        typeof value === "string" &&
                        (CURRENCY_CODES as string[]).includes(value)
                      ) {
                        updatePreferences({
                          currency: value as CurrencyCode,
                        })
                      }
                    }}
                  >
                    <SelectTrigger
                      id="currency"
                      className="w-full @md:w-48"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="end">
                      <SelectGroup>
                        {CURRENCY_ITEMS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <Separator />

                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldLabel htmlFor="hide-amounts">Hide amounts</FieldLabel>
                    <FieldDescription>
                      Mask balances and activity with dots. Handy in public.
                    </FieldDescription>
                  </FieldContent>
                  <Switch
                    id="hide-amounts"
                    checked={preferences.hideBalances}
                    onCheckedChange={(checked) =>
                      updatePreferences({ hideBalances: checked })
                    }
                  />
                </Field>

                <Separator />

                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldLabel htmlFor="weekly-summary">
                      Weekly summary
                    </FieldLabel>
                    <FieldDescription>
                      Show a short recap of your week on the Dashboard.
                    </FieldDescription>
                  </FieldContent>
                  <Switch
                    id="weekly-summary"
                    checked={preferences.weeklySummary}
                    onCheckedChange={(checked) =>
                      updatePreferences({ weeklySummary: checked })
                    }
                  />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-5">
          <Card className="bg-primary text-primary-foreground ring-1 ring-primary/30 [--card-spacing:--spacing(5)]">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <BrandMark className="ring-primary-foreground/15" />
                  <div className="flex flex-col gap-1">
                    <CardTitle className="text-primary-foreground">
                      Install Zyrox
                    </CardTitle>
                    <CardDescription className="text-primary-foreground/70">
                      App-like access, even offline.
                    </CardDescription>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className="border-primary-foreground/20 text-primary-foreground"
                >
                  {isInstalled ? "Installed" : "Free"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <p className="text-sm leading-relaxed text-primary-foreground/70">
                Add Zyrox to your home screen. It opens full screen and keeps
                working without a connection.
              </p>
              {isInstalled ? (
                <p className="flex items-center gap-2 text-sm font-medium text-primary-foreground">
                  <CircleCheckIcon className="size-4" aria-hidden="true" />
                  Zyrox is installed on this device.
                </p>
              ) : canInstall ? (
                <Button
                  onClick={handleInstall}
                  className="h-10 w-fit rounded-xl bg-primary-foreground px-4 text-primary hover:bg-primary-foreground/90"
                >
                  <DownloadIcon data-icon="inline-start" />
                  Install app
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => setInstallHelpOpen(true)}
                  className="h-10 w-fit rounded-xl border-primary-foreground/25 bg-transparent px-4 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                >
                  <DownloadIcon data-icon="inline-start" />
                  How to install
                </Button>
              )}
            </CardContent>
            <CardFooter className="border-primary-foreground/10 bg-primary-foreground/5 text-xs text-primary-foreground/70">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="flex items-center gap-1.5">
                  <ShieldCheckIcon
                    className="size-3.5 text-primary-foreground"
                    aria-hidden="true"
                  />
                  Offline ready
                </span>
                <span className="flex items-center gap-1.5">
                  {isOnline ? (
                    <WifiIcon className="size-3.5" aria-hidden="true" />
                  ) : (
                    <WifiOffIcon className="size-3.5" aria-hidden="true" />
                  )}
                  {isOnline ? "Online" : "Offline"}
                </span>
              </div>
            </CardFooter>
          </Card>

          <Card className="[--card-spacing:--spacing(5)]">
            <CardHeader>
              <CardTitle>Your data</CardTitle>
              <CardDescription>Private by design.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Your accounts and activity stay in this browser. Nothing is sent
                to a server.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExport}
                  className="rounded-lg"
                >
                  <DownloadIcon data-icon="inline-start" />
                  Export
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => importInputRef.current?.click()}
                  className="rounded-lg"
                >
                  <UploadIcon data-icon="inline-start" />
                  Import
                </Button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={(event) => void handleImportFile(event)}
                  className="sr-only"
                  tabIndex={-1}
                  aria-hidden="true"
                />
              </div>
              <Separator />
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setResetOpen(true)}
                  className="rounded-lg"
                >
                  <RefreshCwIcon data-icon="inline-start" />
                  Reset demo data
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setResetAllOpen(true)}
                  className="rounded-lg"
                >
                  <Trash2Icon data-icon="inline-start" />
                  Reset all data
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Zyrox · Private by design · Works offline
      </p>

      <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />

      <Dialog open={installHelpOpen} onOpenChange={setInstallHelpOpen}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Install Zyrox</DialogTitle>
            <DialogDescription>
              Zyrox installs from your browser. No app store is needed.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 text-sm">
            {INSTALL_STEPS.map((step, index) => (
              <div key={step.title} className="flex flex-col gap-3">
                {index > 0 && <Separator />}
                <div className="flex flex-col gap-1">
                  <p className="font-medium text-foreground">{step.title}</p>
                  <p className="leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Got it
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={resetAllOpen} onOpenChange={setResetAllOpen}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive">
              <Trash2Icon />
            </AlertDialogMedia>
            <AlertDialogTitle>Reset all data?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes all accounts, activity, recurring payments, and your
              profile from this browser. Custom categories go back to the
              default list. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleResetAll}>
              Reset all data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive">
              <RefreshCwIcon />
            </AlertDialogMedia>
            <AlertDialogTitle>Reset demo data?</AlertDialogTitle>
            <AlertDialogDescription>
              This restores the sample accounts, activity, profile, and
              preferences. Your changes in this browser will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleReset}>
              Reset data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
