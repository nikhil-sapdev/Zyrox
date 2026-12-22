import { useState } from "react"
import { PlusIcon, ReceiptTextIcon } from "lucide-react"

import { TransactionDialog } from "@/components/transaction-dialog"
import { TransactionRow } from "@/components/transaction-row"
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
import { useFinance, type Transaction } from "@/lib/finance"

type FilterValue = "all" | "income" | "expense"

const FILTER_ITEMS: { value: FilterValue; label: string }[] = [
  { value: "all", label: "All activity" },
  { value: "income", label: "Income only" },
  { value: "expense", label: "Spending only" },
]

export function Reports({
  onAddTransaction,
}: {
  onAddTransaction: () => void
}) {
  const { accounts, transactions, preferences } = useFinance()
  const { currency, hideBalances } = preferences

  const [filter, setFilter] = useState<FilterValue>("all")
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null)

  const accountNames = new Map(accounts.map((account) => [account.id, account.name]))
  const hasAccounts = accounts.length > 0

  const sortedTransactions = [...transactions].sort((a, b) =>
    b.date.localeCompare(a.date)
  )
  const filteredTransactions = sortedTransactions.filter(
    (transaction) => filter === "all" || transaction.type === filter
  )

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
                    setFilter(value)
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
                    onClick={() => setFilter("all")}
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
                  currency={currency}
                  hideAmounts={hideBalances}
                  onEdit={() => setEditingTransaction(transaction)}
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
    </div>
  )
}
