import { useEffect, useState } from "react"
import {
  ChartColumnIcon,
  DownloadIcon,
  LandmarkIcon,
  LayoutDashboardIcon,
  MenuIcon,
  MoonIcon,
  ReceiptTextIcon,
  RefreshCwIcon,
  Repeat2Icon,
  SettingsIcon,
  SunIcon,
  TagsIcon,
  UserIcon,
  WalletCardsIcon,
  XIcon,
} from "lucide-react"

import { BrandMark } from "@/components/brand-mark"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Toaster } from "@/components/ui/sonner"
import { useTheme } from "@/components/theme-provider"
import { useAppUpdate } from "@/hooks/use-app-update"
import { useMediaQuery, usePwaInstall } from "@/hooks/use-pwa"
import { FinanceProvider, useFinance } from "@/lib/finance"
import { cn } from "@/lib/utils"
import { Accounts } from "@/pages/accounts"
import { AccountTypes } from "@/pages/account-types"
import { Budget } from "@/pages/budget"
import { Categories } from "@/pages/categories"
import { Dashboard } from "@/pages/dashboard"
import { RecordExpenses, type RecordTab } from "@/pages/record-expenses"
import { Profile } from "@/pages/profile"
import { Reports } from "@/pages/reports"
import { Settings } from "@/pages/settings"
import { SignIn } from "@/pages/sign-in"

type Page =
  | "dashboard"
  | "accounts"
  | "reports"
  | "record"
  | "customize"
  | "account-types"
  | "budget"
  | "settings"
  | "profile"
  | "sign-in"

interface NavItem {
  key: string
  label: string
  icon: typeof LayoutDashboardIcon
  active: boolean
  onSelect: () => void
}

interface NavSection {
  title: string
  items: NavItem[]
}

const APP_VERSION = __APP_VERSION__

function VersionBadge() {
  return (
    <span className="rounded-full bg-muted px-1.5 py-0.5 text-[0.65rem] leading-none font-medium text-muted-foreground">
      v{APP_VERSION}
    </span>
  )
}

function SidebarNav({ sections }: { sections: NavSection[] }) {
  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-6">
      {sections.map((section) => (
        <div key={section.title} className="flex flex-col gap-1.5">
          <p className="px-3 text-[0.68rem] font-medium tracking-[0.16em] text-muted-foreground uppercase">
            {section.title}
          </p>
          <div className="flex flex-col gap-0.5">
            {section.items.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onSelect}
                  aria-current={item.active ? "page" : undefined}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
                    item.active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </nav>
  )
}

function AppContent() {
  const initialAction =
    new URLSearchParams(window.location.search).get("action") ===
    "add-transaction"
  const [page, setPage] = useState<Page>(() =>
    initialAction ? "record" : "dashboard"
  )
  const [recordTab, setRecordTab] = useState<RecordTab>("regular")
  const [navOpen, setNavOpen] = useState(false)
  const { theme, setTheme } = useTheme()
  const systemPrefersDark = useMediaQuery("(prefers-color-scheme: dark)")
  const { canInstall, promptInstall } = usePwaInstall()
  const { checking: checkingUpdate, checkForUpdate } = useAppUpdate()
  const { pendingCloudReplace, resolveCloudReplace, preferences, updatePreferences } =
    useFinance()

  const isDark =
    theme === "dark" || (theme === "system" && systemPrefersDark)

  useEffect(() => {
    const url = new URL(window.location.href)
    if (url.searchParams.get("action") === "add-transaction") {
      url.searchParams.delete("action")
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`)
    }
  }, [])

  useEffect(() => {
    setTheme(preferences.theme)
  }, [preferences.theme, setTheme])

  useEffect(() => {
    if (!navOpen) {
      return undefined
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setNavOpen(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [navOpen])

  const goTo = (next: Page) => {
    setPage(next)
    setNavOpen(false)
    window.scrollTo({ top: 0 })
  }

  const openRecord = (tab: RecordTab) => {
    setRecordTab(tab)
    goTo("record")
  }

  const handleTabChange = (tab: RecordTab) => {
    setRecordTab(tab)
    window.scrollTo({ top: 0 })
  }

  const toggleTheme = () => {
    const next = isDark ? "light" : "dark"
    setTheme(next)
    updatePreferences({ theme: next })
  }

  const sections: NavSection[] = [
    {
      title: "Overview",
      items: [
        {
          key: "dashboard",
          label: "Dashboard",
          icon: LayoutDashboardIcon,
          active: page === "dashboard",
          onSelect: () => goTo("dashboard"),
        },
        {
          key: "accounts",
          label: "Accounts",
          icon: WalletCardsIcon,
          active: page === "accounts",
          onSelect: () => goTo("accounts"),
        },
        {
          key: "reports",
          label: "Reports",
          icon: ChartColumnIcon,
          active: page === "reports",
          onSelect: () => goTo("reports"),
        },
      ],
    },
    {
      title: "Record Expenses",
      items: [
        {
          key: "record-regular",
          label: "Regular payment",
          icon: ReceiptTextIcon,
          active: page === "record" && recordTab === "regular",
          onSelect: () => openRecord("regular"),
        },
        {
          key: "record-recurring",
          label: "Recurring payment",
          icon: Repeat2Icon,
          active: page === "record" && recordTab === "recurring",
          onSelect: () => openRecord("recurring"),
        },
      ],
    },
    {
      title: "Customize",
      items: [
        {
          key: "categories",
          label: "Categories",
          icon: TagsIcon,
          active: page === "customize",
          onSelect: () => goTo("customize"),
        },
        {
          key: "account-types",
          label: "Account Types",
          icon: LandmarkIcon,
          active: page === "account-types",
          onSelect: () => goTo("account-types"),
        },
        {
          key: "budget",
          label: "Budget limits",
          icon: WalletCardsIcon,
          active: page === "budget",
          onSelect: () => goTo("budget"),
        },
      ],
    },
  ]

  const pageTitle: Record<Page, string> = {
    dashboard: "Overview",
    accounts: "Overview",
    reports: "Overview",
    record: "Record Expenses",
    customize: "Customize",
    "account-types": "Account Types",
    budget: "Budget limits",
    settings: "Settings",
    profile: "Profile",
    "sign-in": "Sign in",
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-48 -right-32 size-[34rem] rounded-full bg-accent/60 blur-3xl dark:bg-accent/25" />
        <div className="absolute top-[38%] -left-48 size-[28rem] rounded-full bg-chart-2/15 blur-3xl dark:bg-chart-2/10" />
      </div>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar p-4 lg:flex">
        <button
          type="button"
          onClick={() => goTo("dashboard")}
          className="mb-6 flex w-fit items-center gap-2.5 rounded-lg px-2 py-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <BrandMark />
          <span className="font-heading text-[1.5rem] leading-none font-semibold tracking-tight">
            Zyrox
          </span>
          <VersionBadge />
        </button>
        <div className="flex-1 overflow-y-auto">
          <SidebarNav sections={sections} />
        </div>
        <p className="px-3 text-xs text-muted-foreground">
          Private by design · Works offline
        </p>
      </aside>

      {navOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setNavOpen(false)}
            className="absolute inset-0 bg-black/40 backdrop-blur-xs"
          />
          <aside
            aria-label="Sidebar"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-sidebar-border bg-sidebar p-4 shadow-2xl"
          >
            <div className="mb-6 flex items-center justify-between gap-2 px-2">
              <button
                type="button"
                onClick={() => goTo("dashboard")}
                className="flex items-center gap-2.5 rounded-lg py-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <BrandMark />
                <span className="font-heading text-[1.5rem] leading-none font-semibold tracking-tight">
                  Zyrox
                </span>
                <VersionBadge />
              </button>
              <Button
                variant="ghost"
                size="icon-lg"
                onClick={() => setNavOpen(false)}
                aria-label="Close navigation"
                className="rounded-full"
              >
                <XIcon />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <SidebarNav sections={sections} />
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-h-svh flex-col lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-xl">
          <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-2 lg:hidden">
              <Button
                variant="ghost"
                size="icon-lg"
                onClick={() => setNavOpen(true)}
                aria-label="Open navigation"
                className="rounded-full"
              >
                <MenuIcon />
              </Button>
              <button
                type="button"
                onClick={() => goTo("dashboard")}
                aria-label="Zyrox home"
                className="flex items-center gap-2 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <BrandMark className="size-8 rounded-lg" />
                <span className="font-heading text-[1.35rem] leading-none font-semibold tracking-tight">
                  Zyrox
                </span>
                <VersionBadge />
              </button>
            </div>
            <p className="hidden text-sm font-medium text-muted-foreground lg:block">
              {pageTitle[page]}
            </p>
            <div className="flex items-center gap-1">
              {canInstall && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void promptInstall()}
                  className="rounded-full"
                >
                  <DownloadIcon data-icon="inline-start" />
                  <span className="hidden sm:inline">Install</span>
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon-lg"
                onClick={toggleTheme}
                aria-label={
                  isDark ? "Switch to light theme" : "Switch to dark theme"
                }
                className="rounded-full"
              >
                {isDark ? <SunIcon /> : <MoonIcon />}
              </Button>
              <Button
                variant="ghost"
                size="icon-lg"
                onClick={() => void checkForUpdate()}
                disabled={checkingUpdate}
                aria-label="Check for updates"
                title="Check for updates"
                className="rounded-full"
              >
                <RefreshCwIcon className={cn(checkingUpdate && "animate-spin")} />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-lg"
                      aria-label="Account menu"
                      title="Account"
                      className={cn(
                        "rounded-full",
                        (page === "profile" ||
                          page === "settings" ||
                          page === "sign-in") &&
                          "bg-muted text-foreground"
                      )}
                    >
                      <UserIcon />
                    </Button>
                  }
                />
                <DropdownMenuContent align="end" className="min-w-44">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Account</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => goTo("profile")}>
                      <UserIcon />
                      Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => goTo("settings")}>
                      <SettingsIcon />
                      Settings
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-10 sm:px-6 sm:pt-8">
          {page === "dashboard" && (
            <Dashboard
              onNavigate={(target) => {
                if (target === "accounts") {
                  goTo("accounts")
                } else if (target === "reports") {
                  goTo("reports")
                } else {
                  openRecord("recurring")
                }
              }}
              onAddTransaction={() => openRecord("regular")}
            />
          )}
          {page === "accounts" && <Accounts />}
          {page === "reports" && (
            <Reports onAddTransaction={() => openRecord("regular")} />
          )}
          {page === "record" && (
            <RecordExpenses tab={recordTab} onTabChange={handleTabChange} />
          )}
          {page === "customize" && <Categories />}
          {page === "account-types" && <AccountTypes />}
          {page === "budget" && <Budget />}
          {page === "settings" && <Settings />}
          {page === "profile" && <Profile onSignIn={() => goTo("sign-in")} />}
          {page === "sign-in" && (
            <SignIn
              onBack={() => goTo("profile")}
              onDone={() => goTo("profile")}
            />
          )}
        </main>
      </div>

      <AlertDialog
        open={Boolean(pendingCloudReplace)}
        onOpenChange={(open) => {
          if (!open) {
            resolveCloudReplace(false)
          }
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Replace local data?</AlertDialogTitle>
            <AlertDialogDescription>
              Your cloud account already has data. Replace the data in this
              browser with the cloud data?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => resolveCloudReplace(false)}>
              Keep local
            </AlertDialogCancel>
            <AlertDialogAction onClick={() => resolveCloudReplace(true)}>
              Use cloud data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Toaster position="bottom-center" />
    </>
  )
}

export function App() {
  return (
    <FinanceProvider>
      <AppContent />
    </FinanceProvider>
  )
}

export default App
