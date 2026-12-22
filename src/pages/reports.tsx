import { useState } from "react"
import { PlusIcon, ReceiptTextIcon, Trash2Icon } from "lucide-react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
} from "recharts"
import { toast } from "sonner"

import { TransactionDialog } from "@/components/transaction-dialog"
import { TransactionRow } from "@/components/transaction-row"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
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
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  advanceDateKey,
  formatAmount,
  toDateKey,
  useFinance,
  type RecurringPayment,
  type Transaction,
} from "@/lib/finance"

type FilterValue = "all" | "income" | "expense"

const FILTER_ITEMS: { value: FilterValue; label: string }[] = [
  { value: "all", label: "All activity" },
  { value: "income", label: "Income only" },
  { value: "expense", label: "Spending only" },
]

const cashflowConfig = {
  income: { label: "Income", color: "#10b981" },
  expense: { label: "Expense", color: "#ef4444" },
} satisfies ChartConfig

const subCategoryConfig = {
  need: { label: "Need", color: "#3b82f6" },
  want: { label: "Want", color: "#f59e0b" },
  saving: { label: "Saving", color: "#10b981" },
  unspecified: { label: "Unspecified", color: "#94a3b8" },
} satisfies ChartConfig

type SubCategoryKey = keyof typeof subCategoryConfig

function subCategoryKey(subCategory?: string): SubCategoryKey {
  if (subCategory === "Need") {
    return "need"
  }
  if (subCategory === "Want") {
    return "want"
  }
  if (subCategory === "Saving") {
    return "saving"
  }
  return "unspecified"
}

const monthShort = new Intl.DateTimeFormat("en-US", { month: "short" })

function monthPrefixOf(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
}

function getRecurringTotalsForMonth(
  payments: RecurringPayment[],
  monthPrefix: string,
  todayKey: string
): { income: number; expense: number } {
  const [year, month] = monthPrefix.split("-").map(Number)
  const monthStart = `${monthPrefix}-01`
  const lastDay = new Date(year, month, 0).getDate()
  const monthEnd = `${monthPrefix}-${String(lastDay).padStart(2, "0")}`
  const totals = { income: 0, expense: 0 }

  for (const payment of payments) {
    if (payment.endDate && payment.nextDate > payment.endDate) {
      continue
    }
    let key = payment.nextDate
    let steps = 0

    while (key < monthStart && steps < 800) {
      key = advanceDateKey(key, payment.frequency)
      steps += 1
    }

    while (key <= monthEnd && key.startsWith(monthPrefix) && steps < 800) {
      if (payment.endDate && key > payment.endDate) {
        break
      }
      if (key >= todayKey) {
        if (payment.kind === "income") {
          totals.income += payment.amount
        } else {
          totals.expense += payment.amount
        }
      }
      key = advanceDateKey(key, payment.frequency)
      steps += 1
    }
  }

  return totals
}

export function Reports({
  onAddTransaction,
}: {
  onAddTransaction: () => void
}) {
  const { accounts, transactions, recurringPayments, preferences, deleteTransaction } =
    useFinance()
  const { currency, defaultCurrency, hideBalances } = preferences

  const now = new Date()
  const todayKey = toDateKey(now)
  const lastMonths = Array.from({ length: 6 }, (_, index) =>
    new Date(now.getFullYear(), now.getMonth() - (5 - index), 1, 12)
  )
  const nextMonths = Array.from({ length: 6 }, (_, index) =>
    new Date(now.getFullYear(), now.getMonth() + index, 1, 12)
  )

  const lastSixMonths = lastMonths.map((date) => {
    const prefix = monthPrefixOf(date)
    const monthItems = transactions.filter((item) =>
      item.date.startsWith(prefix)
    )
    return {
      month: monthShort.format(date),
      income: monthItems
        .filter((item) => item.type === "income")
        .reduce((sum, item) => sum + item.amount, 0),
      expense: monthItems
        .filter((item) => item.type === "expense")
        .reduce((sum, item) => sum + item.amount, 0),
    }
  })

  const nonRecurringExpense = transactions
    .filter(
      (item) =>
        item.type === "expense" &&
        !item.recurringId &&
        lastMonths.some((date) =>
          item.date.startsWith(monthPrefixOf(date))
        )
    )
    .reduce((sum, item) => sum + item.amount, 0)
  const averageMonthlyExpense = nonRecurringExpense / 6

  const nextSixMonths = nextMonths.map((date) => {
    const prefix = monthPrefixOf(date)
    const recurring = getRecurringTotalsForMonth(
      recurringPayments,
      prefix,
      todayKey
    )
    return {
      month: monthShort.format(date),
      income: Math.round(recurring.income * 100) / 100,
      expense:
        Math.round((recurring.expense + averageMonthlyExpense) * 100) / 100,
    }
  })

  const subCategoryTotalsMap: Record<SubCategoryKey, number> = {
    need: 0,
    want: 0,
    saving: 0,
    unspecified: 0,
  }
  for (const item of transactions) {
    if (item.type === "expense") {
      subCategoryTotalsMap[subCategoryKey(item.subCategory)] += item.amount
    }
  }
  const subCategoryTotals = (Object.keys(subCategoryTotalsMap) as SubCategoryKey[])
    .map((key) => ({
      key,
      value: Math.round(subCategoryTotalsMap[key] * 100) / 100,
    }))
    .filter((item) => item.value > 0)
  const subCategoryTotal = subCategoryTotals.reduce(
    (sum, item) => sum + item.value,
    0
  )

  const renderCashflowTooltip = (value: unknown, name: unknown) => (
    <div className="flex w-full items-center justify-between gap-4">
      <span className="text-muted-foreground">
        {name === "income" ? "Income" : "Expense"}
      </span>
      <span className="font-mono font-medium text-foreground tabular-nums">
        {formatAmount(Number(value), currency, {
          from: defaultCurrency,
          hide: hideBalances,
        })}
      </span>
    </div>
  )

  const [filter, setFilter] = useState<FilterValue>("all")
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null)
  const [deleteSelectedOpen, setDeleteSelectedOpen] = useState(false)

  const accountNames = new Map(accounts.map((account) => [account.id, account.name]))
  const hasAccounts = accounts.length > 0

  const sortedTransactions = [...transactions].sort((a, b) =>
    b.date.localeCompare(a.date)
  )
  const filteredTransactions = sortedTransactions.filter(
    (transaction) => filter === "all" || transaction.type === filter
  )
  const selectedCount = filteredTransactions.filter((transaction) =>
    selectedIds.has(transaction.id)
  ).length
  const allVisibleSelected =
    filteredTransactions.length > 0 &&
    selectedCount === filteredTransactions.length

  const handleFilterChange = (value: FilterValue) => {
    setFilter(value)
    setSelectedIds(new Set())
  }

  const toggleSelected = (id: string, checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (checked) {
        next.add(id)
      } else {
        next.delete(id)
      }
      return next
    })
  }

  const toggleAllVisible = (checked: boolean) => {
    setSelectedIds(
      checked
        ? new Set(filteredTransactions.map((transaction) => transaction.id))
        : new Set()
    )
  }

  const handleDeleteOne = () => {
    if (!deleteTarget) {
      return
    }
    deleteTransaction(deleteTarget.id)
    setSelectedIds((current) => {
      const next = new Set(current)
      next.delete(deleteTarget.id)
      return next
    })
    toast.success("Transaction deleted", {
      description: `${deleteTarget.name} was removed.`,
    })
    setDeleteTarget(null)
  }

  const handleDeleteSelected = () => {
    const ids = filteredTransactions
      .filter((transaction) => selectedIds.has(transaction.id))
      .map((transaction) => transaction.id)
    ids.forEach((id) => deleteTransaction(id))
    toast.success(
      ids.length === 1 ? "Transaction deleted" : "Transactions deleted",
      {
        description:
          ids.length === 1
            ? "1 record was removed."
            : `${ids.length} records were removed.`,
      }
    )
    setSelectedIds(new Set())
    setDeleteSelectedOpen(false)
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
          Overview
        </p>
        <h1 className="font-heading text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl">
          Reports
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          See all your activity in one place. Edit any record if something
          changes.
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="[--card-spacing:--spacing(5)]">
          <CardHeader>
            <div className="flex flex-col gap-1">
              <CardTitle>Last 6 months</CardTitle>
              <CardDescription>
                Total income and expense for each month.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={cashflowConfig}
              className="aspect-auto h-[240px] min-h-[240px] w-full"
            >
              <AreaChart
                accessibilityLayer
                data={lastSixMonths}
                margin={{ top: 8, right: 0, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="fill-income-history"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="var(--color-income)"
                      stopOpacity={0.35}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-income)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                  <linearGradient
                    id="fill-expense-history"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="var(--color-expense)"
                      stopOpacity={0.35}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-expense)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  interval={0}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      indicator="line"
                      formatter={renderCashflowTooltip}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Area
                  type="monotone"
                  dataKey="income"
                  stroke="var(--color-income)"
                  fill="url(#fill-income-history)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  stroke="var(--color-expense)"
                  fill="url(#fill-expense-history)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="[--card-spacing:--spacing(5)]">
          <CardHeader>
            <div className="flex flex-col gap-1">
              <CardTitle>Next 6 months</CardTitle>
              <CardDescription>
                Estimated income and expense from recurring payments and your
                average monthly spending.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={cashflowConfig}
              className="aspect-auto h-[240px] min-h-[240px] w-full"
            >
              <AreaChart
                accessibilityLayer
                data={nextSixMonths}
                margin={{ top: 8, right: 0, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="fill-income-forecast"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="var(--color-income)"
                      stopOpacity={0.35}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-income)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                  <linearGradient
                    id="fill-expense-forecast"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="var(--color-expense)"
                      stopOpacity={0.35}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-expense)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  interval={0}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      indicator="line"
                      formatter={renderCashflowTooltip}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Area
                  type="monotone"
                  dataKey="income"
                  stroke="var(--color-income)"
                  fill="url(#fill-income-forecast)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  stroke="var(--color-expense)"
                  fill="url(#fill-expense-forecast)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="[--card-spacing:--spacing(5)]">
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle>Spending by sub-category</CardTitle>
            <CardDescription>
              How your recorded expenses split across Need, Want and Saving.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {subCategoryTotal === 0 ? (
            <Empty className="border border-dashed border-border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ReceiptTextIcon />
                </EmptyMedia>
                <EmptyTitle>No expenses yet</EmptyTitle>
                <EmptyDescription>
                  Add an expense with a sub-category to see this chart.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 sm:items-center">
              <ChartContainer
                config={subCategoryConfig}
                className="mx-auto h-[280px] w-full max-w-[300px] [&_.recharts-pie-label-text]:fill-muted-foreground [&_.recharts-surface]:overflow-visible"
              >
                <PieChart>
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        hideLabel
                        formatter={(value, name) => {
                          const key = String(name).toLowerCase() as SubCategoryKey
                          return (
                            <div className="flex w-full items-center justify-between gap-4">
                              <span className="text-muted-foreground">
                                {subCategoryConfig[key]?.label ?? name}
                              </span>
                              <span className="font-mono font-medium text-foreground tabular-nums">
                                {formatAmount(Number(value), currency, {
                                  from: defaultCurrency,
                                  hide: hideBalances,
                                })}
                              </span>
                            </div>
                          )
                        }}
                      />
                    }
                  />
                  <Pie
                    data={subCategoryTotals}
                    dataKey="value"
                    nameKey="key"
                    outerRadius={80}
                    strokeWidth={2}
                    label={(props) => {
                      const key = String(props.name) as SubCategoryKey
                      const label = subCategoryConfig[key]?.label ?? String(props.name)
                      const percent = Math.round((props.percent ?? 0) * 100)
                      return `${label} ${percent}%`
                    }}
                  >
                    {subCategoryTotals.map((item) => (
                      <Cell
                        key={item.key}
                        fill={`var(--color-${item.key})`}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="flex flex-col gap-3">
                {subCategoryTotals.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-4"
                  >
                    <span className="flex items-center gap-2 text-sm">
                      <span
                        aria-hidden="true"
                        className="size-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: subCategoryConfig[item.key].color,
                        }}
                      />
                      <span className="font-medium">
                        {subCategoryConfig[item.key].label}
                      </span>
                    </span>
                    <span className="text-right text-sm tabular-nums">
                      <span className="font-semibold">
                        {formatAmount(item.value, currency, {
                          from: defaultCurrency,
                          hide: hideBalances,
                        })}
                      </span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {Math.round((item.value / subCategoryTotal) * 100)}%
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="[--card-spacing:--spacing(5)]">
        <CardHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <CardTitle>All activity</CardTitle>
              <CardDescription>
                {filteredTransactions.length} of {transactions.length}{" "}
                {transactions.length === 1 ? "transaction" : "transactions"}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                items={FILTER_ITEMS}
                value={filter}
                onValueChange={(value) => {
                  if (
                    value === "all" ||
                    value === "income" ||
                    value === "expense"
                  ) {
                    handleFilterChange(value)
                  }
                }}
              >
                <SelectTrigger
                  className="w-36"
                  aria-label="Filter transactions"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="start">
                  <SelectGroup>
                    {FILTER_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {filteredTransactions.length > 0 && (
                <label className="flex cursor-pointer items-center gap-2 px-1 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={(event) =>
                      toggleAllVisible(event.target.checked)
                    }
                    aria-label="Select all transactions"
                    className="size-4 cursor-pointer accent-primary"
                  />
                  Select all
                </label>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={onAddTransaction}
                disabled={!hasAccounts}
                title={hasAccounts ? undefined : "Add an account first"}
                className="h-8 rounded-lg"
              >
                <PlusIcon data-icon="inline-start" />
                Add transaction
              </Button>
              {selectedCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDeleteSelectedOpen(true)}
                  aria-label={`Delete ${selectedCount} selected`}
                  className="h-8 rounded-lg text-destructive hover:text-destructive"
                >
                  <Trash2Icon data-icon="inline-start" />
                  Delete
                  <span className="ml-0.5 rounded-full bg-destructive/10 px-1.5 text-xs tabular-nums">
                    {selectedCount}
                  </span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {filteredTransactions.length === 0 ? (
            <Empty className="border border-dashed border-border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ReceiptTextIcon />
                </EmptyMedia>
                <EmptyTitle>
                  {transactions.length === 0
                    ? "No activity yet"
                    : "Nothing matches this filter"}
                </EmptyTitle>
                <EmptyDescription>
                  {transactions.length === 0
                    ? "Add a transaction and it will show up here."
                    : "Try a different filter to see more of your activity."}
                </EmptyDescription>
              </EmptyHeader>
              {transactions.length > 0 && filter !== "all" && (
                <EmptyContent>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleFilterChange("all")}
                    className="rounded-lg"
                  >
                    Show all activity
                  </Button>
                </EmptyContent>
              )}
            </Empty>
          ) : (
            <div className="flex flex-col divide-y divide-border/60 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">
              {filteredTransactions.map((transaction) => (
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
                  selected={selectedIds.has(transaction.id)}
                  onSelectChange={(checked) =>
                    toggleSelected(transaction.id, checked)
                  }
                  onEdit={() => setEditingTransaction(transaction)}
                  onDelete={() => setDeleteTarget(transaction)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <TransactionDialog
        open={editingTransaction !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditingTransaction(null)
          }
        }}
        transaction={editingTransaction}
      />

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null)
          }
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive">
              <Trash2Icon />
            </AlertDialogMedia>
            <AlertDialogTitle>
              Delete {deleteTarget?.name ?? "this transaction"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes the record and updates your account balance. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDeleteOne}>
              Delete transaction
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deleteSelectedOpen}
        onOpenChange={setDeleteSelectedOpen}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive">
              <Trash2Icon />
            </AlertDialogMedia>
            <AlertDialogTitle>
              Delete {selectedCount}{" "}
              {selectedCount === 1 ? "transaction" : "transactions"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes the selected records and updates your account
              balances. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDeleteSelected}
            >
              Delete selected
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
