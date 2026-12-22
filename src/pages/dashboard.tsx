import {
  ArrowDownLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CircleCheckIcon,
  PlusIcon,
  ReceiptTextIcon,
  SparklesIcon,
  TrendingUpIcon,
} from "lucide-react"
import { Bar, BarChart, CartesianGrid, Cell, XAxis } from "recharts"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Progress } from "@/components/ui/progress"
import { TransactionRow } from "@/components/transaction-row"
import {
  formatAmount,
  formatSigned,
  getUpcomingOccurrences,
  toDateKey,
  useFinance,
} from "@/lib/finance"
import { cn } from "@/lib/utils"
const chartConfig = {
  spending: { label: "Spent", color: "var(--chart-1)" },
  today: { label: "Today", color: "var(--chart-2)" },
} satisfies ChartConfig

const weekdayShort = new Intl.DateTimeFormat("en-US", { weekday: "short" })
const weekdayLong = new Intl.DateTimeFormat("en-US", { weekday: "long" })
const monthDay = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
})
const monthYear = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
})
const monthShort = new Intl.DateTimeFormat("en-US", { month: "short" })
const dayNumber = new Intl.DateTimeFormat("en-US", { day: "numeric" })
const fullDate = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
})

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) {
    return "Good morning"
  }
  if (hour < 18) {
    return "Good afternoon"
  }
  return "Good evening"
}

export function Dashboard({
  onNavigate,
  onAddTransaction,
}: {
  onNavigate: (target: "accounts" | "reports" | "recurring") => void
  onAddTransaction: () => void
}) {
  const {
    accounts,
    transactions,
    recurringPayments,
    profile,
    preferences,
    monthlyBudget,
    budgetGroups,
    recordRecurringPayment,
  } = useFinance()
  const { currency, defaultCurrency, hideBalances, weeklySummary } = preferences

  const now = new Date()
  const todayKey = toDateKey(now)
  const monthPrefix = todayKey.slice(0, 7)

  const netWorth = accounts.reduce((sum, account) => sum + account.balance, 0)
  const accountNames = new Map(accounts.map((account) => [account.id, account.name]))

  const weeklyData = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now)
    date.setHours(12, 0, 0, 0)
    date.setDate(date.getDate() - (6 - index))
    const key = toDateKey(date)
    const spent = transactions
      .filter((item) => item.type === "expense" && item.date === key)
      .reduce((sum, item) => sum + item.amount, 0)

    return {
      key,
      day: weekdayShort.format(date),
      fullDay: weekdayLong.format(date),
      rangeLabel: monthDay.format(date),
      spent,
      isToday: index === 6,
    }
  })

  const weeklyKeys = new Set(weeklyData.map((day) => day.key))
  const weeklyTotal = weeklyData.reduce((sum, day) => sum + day.spent, 0)
  const weeklyCount = transactions.filter(
    (item) => item.type === "expense" && weeklyKeys.has(item.date)
  ).length
  const topDay = weeklyData.reduce((best, day) =>
    day.spent > best.spent ? day : best
  )

  const monthTransactions = transactions.filter((item) =>
    item.date.startsWith(monthPrefix)
  )
  const monthIncome = monthTransactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + item.amount, 0)
  const monthSpending = monthTransactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + item.amount, 0)
  const incomeCount = monthTransactions.filter(
    (item) => item.type === "income"
  ).length
  const monthNet = monthIncome - monthSpending
  const savingsRate =
    monthIncome > 0
      ? Math.max(0, Math.round((monthNet / monthIncome) * 100))
      : 0

  const budgetPercent = Math.round((monthSpending / monthlyBudget) * 100)
  const budgetRemaining = monthlyBudget - monthSpending
  const groupedCategories = new Set(
    budgetGroups.flatMap((group) => group.categories)
  )
  const budgetGroupsView = budgetGroups.map((group, index) => {
    const isLastGroup = index === budgetGroups.length - 1
    return {
      ...group,
      spent: monthTransactions
        .filter(
          (item) =>
            item.type === "expense" &&
            (group.categories.includes(item.category) ||
              (isLastGroup && !groupedCategories.has(item.category)))
        )
        .reduce((sum, item) => sum + item.amount, 0),
    }
  })

  const recentTransactions = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5)

  const upcomingPayments = getUpcomingOccurrences(
    recurringPayments.filter((payment) => payment.kind !== "income"),
    monthPrefix,
    todayKey
  )
  const upcomingTotal = upcomingPayments.reduce(
    (sum, item) => sum + item.payment.amount,
    0
  )

  const handleRecordRecurring = (paymentId: string, name: string, amount: number) => {
    recordRecurringPayment(paymentId)
    toast.success("Payment recorded", {
      description: `${name} · ${formatAmount(amount, currency, { from: defaultCurrency, hide: hideBalances })}`,
    })
  }

  const firstName = profile.name.trim().split(/\s+/)[0] || "there"
  const hasAccounts = accounts.length > 0

  const netWorthText = formatAmount(netWorth, currency, {
    from: defaultCurrency,
    hide: hideBalances,
  })
  const netWorthLength = netWorthText.length
  const netWorthSizeClass =
    netWorthLength <= 10
      ? "text-[3.4rem] sm:text-6xl"
      : netWorthLength <= 12
        ? "text-[2.9rem] sm:text-5xl"
        : netWorthLength <= 14
          ? "text-[2.4rem] sm:text-4xl"
          : netWorthLength <= 17
            ? "text-[2rem] sm:text-3xl"
            : netWorthLength <= 20
              ? "text-[1.7rem] sm:text-2xl"
              : "text-[1.4rem] sm:text-xl"

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
            {fullDate.format(now)}
          </p>
          <h1 className="font-heading text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl">
            {getGreeting()}, {firstName}.
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Here is how your money is doing this month.
          </p>
        </div>
        <Button
          size="lg"
          onClick={onAddTransaction}
          disabled={!hasAccounts}
          title={hasAccounts ? undefined : "Add an account first"}
          className="h-10 w-fit rounded-xl px-4"
        >
          <PlusIcon data-icon="inline-start" />
          Add transaction
        </Button>
      </section>

      {weeklySummary && (
        <Alert
          role="note"
          className="border-primary/10 bg-accent/50 [&>svg]:text-primary"
        >
          <SparklesIcon />
          <AlertTitle>Week in review</AlertTitle>
          <AlertDescription>
            You spent{" "}
            <span className="font-medium text-foreground">
              {formatAmount(weeklyTotal, currency, { from: defaultCurrency, hide: hideBalances })}
            </span>{" "}
            across {weeklyCount} {weeklyCount === 1 ? "purchase" : "purchases"}{" "}
            in the last 7 days.
            {weeklyTotal > 0 &&
              ` Biggest day: ${topDay.fullDay} (${formatAmount(topDay.spent, currency, { from: defaultCurrency, hide: hideBalances })}).`}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="relative overflow-hidden rounded-3xl border-0 bg-primary text-primary-foreground ring-1 ring-primary/30 [--card-spacing:--spacing(6)] lg:col-span-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 -right-24 size-80 rounded-full border border-primary-foreground/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-8 size-72 rounded-full border border-primary-foreground/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -bottom-28 size-72 rounded-full bg-primary-foreground/10 blur-3xl"
          />

          <CardHeader className="relative">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="border-primary-foreground/15 bg-primary-foreground/10 text-primary-foreground"
              >
                Total balance
              </Badge>
              <span className="text-xs text-primary-foreground/70">
                Across {accounts.length}{" "}
                {accounts.length === 1 ? "account" : "accounts"}
              </span>
            </div>
          </CardHeader>

          <CardContent className="relative flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <p
                className={cn(
                  "font-heading leading-[0.95] font-semibold tracking-tight break-words tabular-nums",
                  netWorthSizeClass,
                  netWorth < 0
                    ? "text-red-400 dark:text-red-600"
                    : netWorth > 0
                      ? "text-emerald-400 dark:text-emerald-600"
                      : ""
                )}
              >
                {netWorthText}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className="text-primary-foreground/70">Net this month</span>
                <span className="inline-flex items-center gap-1 font-medium text-primary-foreground">
                  <TrendingUpIcon className="size-4" aria-hidden="true" />
                  {formatSigned(monthNet, currency, { from: defaultCurrency, hide: hideBalances })}
                </span>
                {monthIncome > 0 && (
                  <span className="text-primary-foreground/70">
                    · {savingsRate}% of income kept
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={onAddTransaction}
                disabled={!hasAccounts}
                title={hasAccounts ? undefined : "Add an account first"}
                className="h-10 rounded-xl bg-primary-foreground px-4 text-primary hover:bg-primary-foreground/90"
              >
                <PlusIcon data-icon="inline-start" />
                Add transaction
              </Button>
              <Button
                variant="ghost"
                onClick={() => onNavigate("accounts")}
                className="h-10 rounded-xl px-4 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                View accounts
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1 lg:grid-rows-2">
          <Card className="flex-1 justify-between [--card-spacing:--spacing(5)]">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <ArrowDownLeftIcon className="size-4" aria-hidden="true" />
                  </span>
                  Income
                </div>
                <Badge variant="secondary">
                  This month
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              <p className="font-heading text-4xl leading-none font-semibold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400">
                {formatAmount(monthIncome, currency, { from: defaultCurrency, hide: hideBalances })}
              </p>
              <p className="text-xs text-muted-foreground">
                {incomeCount} {incomeCount === 1 ? "payment" : "payments"}{" "}
                received
              </p>
            </CardContent>
          </Card>

          <Card className="flex-1 justify-between [--card-spacing:--spacing(5)]">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-chart-2/20 text-chart-3">
                    <ArrowUpRightIcon className="size-4" aria-hidden="true" />
                  </span>
                  Spending
                </div>
                <Badge
                  variant={budgetPercent > 100 ? "destructive" : "secondary"}
                >
                  {budgetPercent}% of budget
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <div className="flex flex-col gap-1">
                <p className="font-heading text-4xl leading-none font-semibold tracking-tight tabular-nums">
                  {formatAmount(monthSpending, currency, { from: defaultCurrency,
                    hide: hideBalances,
                  })}
                </p>
                <p className="text-xs text-muted-foreground">
                  {budgetRemaining >= 0
                    ? `${formatAmount(budgetRemaining, currency, { from: defaultCurrency, hide: hideBalances })} left in your budget`
                    : `${formatAmount(Math.abs(budgetRemaining), currency, { from: defaultCurrency, hide: hideBalances })} over budget`}
                </p>
              </div>
              <Progress
                value={Math.min(100, budgetPercent)}
                className="gap-0"
              />
            </CardContent>
          </Card>
        </div>

        <Card className="[--card-spacing:--spacing(5)] lg:col-span-7">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <CardTitle>Spending this week</CardTitle>
                <CardDescription>
                  Daily spending, last 7 days. Today is highlighted.
                </CardDescription>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-heading text-3xl leading-none font-semibold tracking-tight tabular-nums">
                  {formatAmount(weeklyTotal, currency, { from: defaultCurrency, hide: hideBalances })}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {weeklyData[0]?.rangeLabel} – {weeklyData[6]?.rangeLabel}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={chartConfig}
              className="aspect-auto h-[220px] min-h-[220px] w-full"
            >
              <BarChart
                accessibilityLayer
                data={weeklyData}
                margin={{ top: 8, right: 0, left: 0, bottom: 0 }}
                barCategoryGap="28%"
              >
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  interval={0}
                />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      hideIndicator
                      formatter={(value) => (
                        <div className="flex w-full items-center justify-between gap-4">
                          <span className="text-muted-foreground">Spent</span>
                          <span className="font-mono font-medium text-foreground tabular-nums">
                            {formatAmount(Number(value), currency, { from: defaultCurrency,
                              hide: hideBalances,
                            })}
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                <Bar dataKey="spent" fill="var(--color-spending)" radius={6}>
                  {weeklyData.map((day) => (
                    <Cell
                      key={day.key}
                      fill={
                        day.isToday
                          ? "var(--color-today)"
                          : "var(--color-spending)"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="[--card-spacing:--spacing(5)] lg:col-span-5">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <CardTitle>Monthly budget</CardTitle>
                <CardDescription>{monthYear.format(now)}</CardDescription>
              </div>
              <Badge
                variant={budgetPercent > 100 ? "destructive" : "secondary"}
              >
                {budgetPercent}% used
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="font-heading text-3xl leading-none font-semibold tracking-tight tabular-nums">
                  {formatAmount(Math.abs(budgetRemaining), currency, { from: defaultCurrency,
                    hide: hideBalances,
                    decimals: 0,
                  })}
                </span>
                <span className="text-sm text-muted-foreground">
                  {budgetRemaining >= 0 ? "left" : "over"} of{" "}
                  {formatAmount(monthlyBudget, currency, { from: defaultCurrency, decimals: 0 })}
                </span>
              </div>
              <Progress
                value={Math.min(100, budgetPercent)}
                className="gap-0"
              />
            </div>

            <div className="flex flex-col gap-3">
              {budgetGroupsView.map((group) => {
                const used = Math.min(
                  100,
                  Math.round((group.spent / group.budget) * 100)
                )

                return (
                  <div key={group.name} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="size-2 shrink-0 rounded-full"
                          style={{ backgroundColor: group.color }}
                        />
                        <span className="truncate font-medium">
                          {group.name}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {formatAmount(group.spent, currency, { from: defaultCurrency,
                          hide: hideBalances,
                          decimals: 0,
                        })}{" "}
                        <span className="text-muted-foreground/60">/</span>{" "}
                        {formatAmount(group.budget, currency, { from: defaultCurrency,
                          decimals: 0,
                        })}
                      </span>
                    </div>
                    <Progress value={used} className="gap-0" />
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="[--card-spacing:--spacing(5)] lg:col-span-5">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <CardTitle>Upcoming this month</CardTitle>
                <CardDescription>
                  {monthYear.format(now)} · {upcomingPayments.length}{" "}
                  {upcomingPayments.length === 1 ? "payment" : "payments"}
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onNavigate("recurring")}
                className="rounded-full"
              >
                Manage
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {upcomingPayments.length === 0 ? (
              <Empty className="border border-dashed border-border">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <ReceiptTextIcon />
                  </EmptyMedia>
                  <EmptyTitle>Nothing due this month</EmptyTitle>
                  <EmptyDescription>
                    Add a recurring payment to see it here.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs text-muted-foreground">
                    Total due
                  </span>
                  <span className="font-heading text-2xl leading-none font-semibold tracking-tight tabular-nums">
                    {formatAmount(upcomingTotal, currency, { from: defaultCurrency,
                      hide: hideBalances,
                    })}
                  </span>
                </div>
                <div className="flex flex-col divide-y divide-border/60">
                  {upcomingPayments.map((item) => {
                    const dueDate = new Date(`${item.dateKey}T12:00:00`)
                    const targetName = item.payment.targetAccountId
                      ? accountNames.get(item.payment.targetAccountId)
                      : undefined
                    const destination =
                      item.payment.kind === "debt"
                        ? `To debt${targetName ? ` · ${targetName}` : ""}`
                        : item.payment.kind === "savings"
                          ? `To savings${targetName ? ` · ${targetName}` : ""}`
                          : (accountNames.get(item.payment.accountId) ??
                            "Account")

                    return (
                      <div
                        key={`${item.payment.id}-${item.dateKey}`}
                        className="flex items-center gap-3 py-2.5"
                      >
                        <div className="flex w-11 shrink-0 flex-col items-center rounded-lg bg-muted px-1 py-1.5 text-center">
                          <span className="text-[0.6rem] leading-none font-medium tracking-wide text-muted-foreground uppercase">
                            {monthShort.format(dueDate)}
                          </span>
                          <span className="mt-0.5 text-sm leading-none font-semibold tabular-nums">
                            {dayNumber.format(dueDate)}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">
                            {item.payment.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.overdue && (
                              <span className="font-medium text-destructive">
                                Overdue ·{" "}
                              </span>
                            )}
                            {destination}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className="text-sm font-semibold tabular-nums">
                            {formatAmount(item.payment.amount, currency, { from: defaultCurrency,
                              hide: hideBalances,
                            })}
                          </span>
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() =>
                              handleRecordRecurring(
                                item.payment.id,
                                item.payment.name,
                                item.payment.amount
                              )
                            }
                            aria-label={`Record ${item.payment.name} payment`}
                            className="rounded-md"
                          >
                            <CircleCheckIcon data-icon="inline-start" />
                            Record
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="[--card-spacing:--spacing(5)] lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col gap-1">
                <CardTitle>Recent activity</CardTitle>
                <CardDescription>Your latest money moves.</CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onNavigate("reports")}
                className="rounded-full"
              >
                View all
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recentTransactions.length === 0 ? (
              <Empty className="border border-dashed border-border">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <ReceiptTextIcon />
                  </EmptyMedia>
                  <EmptyTitle>No activity yet</EmptyTitle>
                  <EmptyDescription>
                    Add your first transaction to see it here.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="flex flex-col divide-y divide-border/60 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">
                {recentTransactions.map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    accountName={accountNames.get(transaction.accountId)}
                    toAccountName={
                      transaction.toAccountId
                        ? accountNames.get(transaction.toAccountId)
                        : undefined
                    }
                    currency={currency}
                    defaultCurrency={defaultCurrency}
                    hideAmounts={hideBalances}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
