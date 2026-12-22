import { useEffect, useState } from "react"
import {
  DownloadIcon,
  LayoutDashboardIcon,
  MoonIcon,
  SettingsIcon,
  SunIcon,
  WalletCardsIcon,
} from "lucide-react"

import { BrandMark } from "@/components/brand-mark"
import { TransactionDialog } from "@/components/transaction-dialog"
import { Button } from "@/components/ui/button"
import { Toaster } from "@/components/ui/sonner"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { useTheme } from "@/components/theme-provider"
import { useMediaQuery, usePwaInstall } from "@/hooks/use-pwa"
import { FinanceProvider } from "@/lib/finance"
import { Accounts } from "@/pages/accounts"
import { Dashboard } from "@/pages/dashboard"
import { Settings } from "@/pages/settings"

type TabValue = "dashboard" | "accounts" | "settings"

const NAV_ITEMS: {
  value: TabValue
  label: string
  icon: typeof LayoutDashboardIcon
}[] = [
  { value: "dashboard", label: "Dashboard", icon: LayoutDashboardIcon },
  { value: "accounts", label: "Accounts", icon: WalletCardsIcon },
  { value: "settings", label: "Settings", icon: SettingsIcon },
]

function AppContent() {
  const [tab, setTab] = useState<TabValue>("dashboard")
  const [transactionOpen, setTransactionOpen] = useState(
    () =>
      new URLSearchParams(window.location.search).get("action") ===
      "add-transaction"
  )
  const { theme, setTheme } = useTheme()
  const systemPrefersDark = useMediaQuery("(prefers-color-scheme: dark)")
  const { canInstall, promptInstall } = usePwaInstall()

  const isDark =
    theme === "dark" || (theme === "system" && systemPrefersDark)

  useEffect(() => {
    const url = new URL(window.location.href)
    if (url.searchParams.get("action") === "add-transaction") {
      url.searchParams.delete("action")
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`)
    }
  }, [])

  const handleTabChange = (value: unknown) => {
    if (value === "dashboard" || value === "accounts" || value === "settings") {
      setTab(value)
      window.scrollTo({ top: 0 })
    }
  }

  const handleNavigate = (next: TabValue) => {
    setTab(next)
    window.scrollTo({ top: 0 })
  }

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark")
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

      <Tabs
        value={tab}
        onValueChange={handleTabChange}
        className="flex min-h-svh flex-col gap-0"
      >
        <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
          <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <BrandMark />
              <span className="font-heading text-[1.5rem] leading-none font-semibold tracking-tight">
                Pennant
              </span>
            </div>
            <div className="flex items-center gap-1">
              {canInstall && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void promptInstall()}
                  className="rounded-full"
                >
                  <DownloadIcon data-icon="inline-start" />
                  Install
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
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-32 sm:px-6 sm:pt-8">
          <TabsContent value="dashboard">
            <Dashboard
              onNavigate={handleNavigate}
              onAddTransaction={() => setTransactionOpen(true)}
            />
          </TabsContent>
          <TabsContent value="accounts">
            <Accounts onAddTransaction={() => setTransactionOpen(true)} />
          </TabsContent>
          <TabsContent value="settings">
            <Settings />
          </TabsContent>
        </main>

        <TabsList
          aria-label="Main navigation"
          className="fixed bottom-[max(0.85rem,env(safe-area-inset-bottom))] left-1/2 z-50 h-auto w-[calc(100%-2rem)] max-w-md -translate-x-1/2 gap-1 rounded-2xl border border-border/70 bg-card/90 p-1.5 text-muted-foreground shadow-xl backdrop-blur-xl group-data-horizontal/tabs:h-auto"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon

            return (
              <TabsTrigger
                key={item.value}
                value={item.value}
                className="h-auto flex-1 flex-col gap-1 rounded-xl px-3 py-2 text-[0.7rem] leading-none font-medium text-muted-foreground transition-all after:hidden hover:bg-muted/60 hover:text-foreground data-active:bg-primary data-active:text-primary-foreground data-active:shadow-sm dark:text-muted-foreground dark:hover:text-foreground dark:data-active:bg-primary dark:data-active:text-primary-foreground [&_svg:not([class*='size-'])]:size-[1.15rem]"
              >
                <Icon aria-hidden="true" />
                <span>{item.label}</span>
              </TabsTrigger>
            )
          })}
        </TabsList>
      </Tabs>

      <TransactionDialog
        open={transactionOpen}
        onOpenChange={setTransactionOpen}
      />
      <Toaster position="top-center" />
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
