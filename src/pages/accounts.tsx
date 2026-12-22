import { useState } from "react"
import {
  EllipsisIcon,
  LandmarkIcon,
  PencilIcon,
  PlusIcon,
  ReceiptTextIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { AccountDialog } from "@/components/account-dialog"
import { AccountTypeIcon } from "@/components/category-icon"
import { TransactionRow } from "@/components/transaction-row"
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
  ACCOUNT_TYPE_LABELS,
  formatAmount,
  toDateKey,
  useFinance,
  type Account,
} from "@/lib/finance"
import { cn } from "@/lib/utils"

type FilterValue = "all" | "income" | "expense"

const FILTER_ITEMS: { value: FilterValue; label: string }[] = [
  { value: "all", label: "All activity" },
  { value: "income", label: "Income only" },
  { value: "expense", label: "Spending only" },
]

export function Accounts({
  onAddTransaction,
}: {
  onAddTransaction: () => void
}) {
  const {
    accounts,
    transactions,
    preferences,
    deleteAccount,
  } = useFinance()
  const { currency, hideBalances } = preferences

  const [accountDialogOpen, setAccountDialogOpen] = useState(false)
  const [editingAccount, setEditingAccount] = useState<Account | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Account | null>(null)
  const [filter, setFilter] = useState<FilterValue>("all")

  const monthPrefix = toDateKey(new Date()).slice(0, 7)
  const accountNames = new Map(accounts.map((account) => [account.id, account.name]))
  const hasAccounts = accounts.length > 0

  const sortedTransactions = [...transactions].sort((a, b) =>
    b.date.localeCompare(a.date)
  )
  const filteredTransactions = sortedTransactions.filter(
    (transaction) => filter === "all" || transaction.type === filter
  )

  const openAddAccount = () => {
    setEditingAccount(null)
    setAccountDialogOpen(true)
  }

  const openEditAccount = (account: Account) => {
    setEditingAccount(account)
    setAccountDialogOpen(true)
  }

  const handleAccountDialogChange = (open: boolean) => {
    setAccountDialogOpen(open)
    if (!open) {
      setEditingAccount(null)
    }
  }

  const linkedTransactionCount = deleteTarget
    ? transactions.filter(
        (transaction) => transaction.accountId === deleteTarget.id
      ).length
    : 0

  const handleDeleteAccount = () => {
    if (!deleteTarget) {
      return
    }

    deleteAccount(deleteTarget.id)
    toast.success("Account deleted", {
      description: `${deleteTarget.name} and its activity were removed.`,
    })
    setDeleteTarget(null)
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
            Overview
          </p>
          <h1 className="font-heading text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl">
            Accounts
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Every balance in one calm place.
          </p>
        </div>
        <Button
          size="lg"
          onClick={openAddAccount}
          className="h-10 w-fit rounded-xl px-4"
        >
          <PlusIcon data-icon="inline-start" />
          Add account
        </Button>
      </section>

      {!hasAccounts ? (
        <Card className="[--card-spacing:--spacing(6)]">
          <CardContent>
            <Empty className="border border-dashed border-border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <LandmarkIcon />
                </EmptyMedia>
                <EmptyTitle>No accounts yet</EmptyTitle>
                <EmptyDescription>
                  Add a bank account, card, or investment to see your full
                  picture.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button onClick={openAddAccount} className="rounded-xl">
                  <PlusIcon data-icon="inline-start" />
                  Add your first account
                </Button>
              </EmptyContent>
            </Empty>
          </CardContent>
        </Card>
      ) : (
        <section
          aria-label="Your accounts"
          className="grid gap-4 md:grid-cols-2"
        >
          {accounts.map((account) => {
            const monthCount = transactions.filter(
              (transaction) =>
                transaction.accountId === account.id &&
                transaction.date.startsWith(monthPrefix)
            ).length

            return (
              <Card
                key={account.id}
                className="[--card-spacing:--spacing(5)] transition-shadow hover:shadow-md"
              >
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <AccountTypeIcon type={account.type} />
                    <div className="min-w-0 flex-1">
                      <CardTitle className="truncate text-base">
                        {account.name}
                      </CardTitle>
                      <CardDescription className="truncate text-xs">
                        {account.institution} · •••• {account.last4}
                      </CardDescription>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Options for ${account.name}`}
                            className="-mt-1 -mr-1 rounded-full"
                          />
                        }
                      >
                        <EllipsisIcon />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuGroup>
                          <DropdownMenuLabel>
                            Manage account
                          </DropdownMenuLabel>
                          <DropdownMenuItem
                            onClick={() => openEditAccount(account)}
                          >
                            <PencilIcon />
                            Edit account
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setDeleteTarget(account)}
                          >
                            <Trash2Icon />
                            Delete account
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>

                <CardContent className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
                      Current balance
                    </span>
                    <Badge variant="secondary">
                      {ACCOUNT_TYPE_LABELS[account.type]}
                    </Badge>
                  </div>
                  <p
                    className={cn(
                      "font-heading text-4xl leading-none font-semibold tracking-tight tabular-nums",
                      account.balance < 0 && "text-destructive"
                    )}
                  >
                    {formatAmount(account.balance, currency, {
                      hide: hideBalances,
                    })}
                  </p>
                </CardContent>

                <CardFooter className="text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <ReceiptTextIcon
                      className="size-3.5"
                      aria-hidden="true"
                    />
                    {monthCount === 0
                      ? "No activity this month"
                      : `${monthCount} ${monthCount === 1 ? "transaction" : "transactions"} this month`}
                  </span>
                </CardFooter>
              </Card>
            )
          })}

          <Button
            variant="outline"
            onClick={openAddAccount}
            className="h-auto min-h-44 w-full flex-col gap-2 rounded-xl border-dashed bg-transparent text-sm font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          >
            <span className="flex size-10 items-center justify-center rounded-full bg-muted text-foreground">
              <PlusIcon />
            </span>
            Add another account
          </Button>
        </section>
      )}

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
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AccountDialog
        open={accountDialogOpen}
        onOpenChange={handleAccountDialogChange}
        account={editingAccount}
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
              Delete {deleteTarget?.name ?? "this account"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes the account and its {linkedTransactionCount} linked{" "}
              {linkedTransactionCount === 1
                ? "transaction"
                : "transactions"}
              . This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDeleteAccount}
            >
              Delete account
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
