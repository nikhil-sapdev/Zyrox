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
  formatAmount,
  toDateKey,
  useFinance,
  type Account,
} from "@/lib/finance"
import { cn } from "@/lib/utils"

export function Accounts() {
  const {
    accounts,
    accountTypes,
    transactions,
    preferences,
    deleteAccount,
  } = useFinance()
  const { currency, defaultCurrency, hideBalances } = preferences
  const typeName = (typeId: string) =>
    accountTypes.find((type) => type.id === typeId)?.name ?? "Account"

  const [accountDialogOpen, setAccountDialogOpen] = useState(false)
  const [editingAccount, setEditingAccount] = useState<Account | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Account | null>(null)

  const monthPrefix = toDateKey(new Date()).slice(0, 7)
  const hasAccounts = accounts.length > 0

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
                        {account.last4
                          ? `Account · •••• ${account.last4}`
                          : "Account number not set"}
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
                      {typeName(account.type)}
                    </Badge>
                  </div>
                  <p
                    className={cn(
                      "font-heading text-4xl leading-none font-semibold tracking-tight tabular-nums",
                      account.balance < 0 && "text-destructive"
                    )}
                  >
                    {formatAmount(account.balance, currency, { from: defaultCurrency,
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
