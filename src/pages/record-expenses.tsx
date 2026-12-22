import { useState } from "react"
import {
  CircleCheckIcon,
  CreditCardIcon,
  PencilIcon,
  PiggyBankIcon,
  ReceiptTextIcon,
  Repeat2Icon,
  Trash2Icon,
  TrendingUpIcon,
} from "lucide-react"
import { toast } from "sonner"

import { RecurringPaymentForm } from "@/components/recurring-form"
import { TransactionForm } from "@/components/transaction-dialog"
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
  Dialog,
  DialogContent,
} from "@/components/ui/dialog"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  FREQUENCY_LABELS,
  RECURRING_KIND_LABELS,
  formatAmount,
  formatDateLabel,
  monthlyEquivalent,
  remainingOccurrences,
  useFinance,
  type RecurringPayment,
} from "@/lib/finance"

export type RecordTab = "regular" | "recurring"

export function RecordExpenses({
  tab,
  onTabChange,
}: {
  tab: RecordTab
  onTabChange: (tab: RecordTab) => void
}) {
  const {
    accounts,
    recurringPayments,
    preferences,
    recordRecurringPayment,
    deleteRecurringPayment,
  } = useFinance()
  const { currency, defaultCurrency, hideBalances } = preferences
  const [deleteTarget, setDeleteTarget] = useState<RecurringPayment | null>(
    null
  )
  const [editTarget, setEditTarget] = useState<RecurringPayment | null>(null)

  const accountNames = new Map(
    accounts.map((account) => [account.id, account.name])
  )

  const monthlyTotals = recurringPayments.reduce(
    (totals, payment) => {
      const value = monthlyEquivalent(payment)
      if (payment.kind === "debt") {
        totals.debt += value
      } else if (payment.kind === "savings") {
        totals.savings += value
      } else if (payment.kind === "regular") {
        totals.regular += value
      }
      return totals
    },
    { regular: 0, debt: 0, savings: 0 }
  )

  const sortedRecurring = [...recurringPayments].sort((a, b) =>
    a.nextDate.localeCompare(b.nextDate)
  )

  const handleRecord = (payment: RecurringPayment) => {
    recordRecurringPayment(payment.id)
    toast.success("Payment recorded", {
      description: `${payment.name} · ${formatAmount(payment.amount, currency, { from: defaultCurrency, hide: hideBalances })}`,
    })
  }

  const handleDelete = () => {
    if (!deleteTarget) {
      return
    }
    deleteRecurringPayment(deleteTarget.id)
    toast.success("Recurring payment deleted", {
      description: `${deleteTarget.name} was removed.`,
    })
    setDeleteTarget(null)
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
          Record Expenses
        </p>
        <h1 className="font-heading text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl">
          Record expenses
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Add one payment now, or set up a payment that repeats.
        </p>
      </section>

      <Tabs
        value={tab}
        onValueChange={(value) => {
          if (value === "regular" || value === "recurring") {
            onTabChange(value)
            window.scrollTo({ top: 0 })
          }
        }}
        className="gap-5"
      >
        <TabsList
          aria-label="Payment type"
          className="grid h-auto w-full grid-cols-2 gap-1 rounded-xl bg-muted/70 p-1 sm:inline-flex sm:w-fit"
        >
          <TabsTrigger
            value="regular"
            className="h-9 rounded-lg px-4 text-sm text-muted-foreground after:hidden data-active:bg-card data-active:text-foreground data-active:shadow-sm dark:data-active:bg-card dark:data-active:text-foreground"
          >
            <ReceiptTextIcon aria-hidden="true" />
            Regular payment
          </TabsTrigger>
          <TabsTrigger
            value="recurring"
            className="h-9 rounded-lg px-4 text-sm text-muted-foreground after:hidden data-active:bg-card data-active:text-foreground data-active:shadow-sm dark:data-active:bg-card dark:data-active:text-foreground"
          >
            <Repeat2Icon aria-hidden="true" />
            Recurring payment
          </TabsTrigger>
        </TabsList>

        <TabsContent value="regular">
          <Card className="[--card-spacing:--spacing(6)]">
            <CardContent>
              <TransactionForm embedded onDone={() => undefined} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recurring">
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="[--card-spacing:--spacing(6)] lg:col-span-5">
              <CardContent>
                <RecurringPaymentForm />
              </CardContent>
            </Card>

            <Card className="[--card-spacing:--spacing(5)] lg:col-span-7">
              <CardHeader>
                <div className="flex flex-col gap-1">
                  <CardTitle>Your recurring payments</CardTitle>
                  <CardDescription>
                    Monthly totals, including money that goes to debt and
                    savings.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-muted/60 p-3">
                    <p className="text-[0.68rem] font-medium tracking-[0.1em] text-muted-foreground uppercase">
                      Regular
                    </p>
                    <p className="mt-1 font-heading text-lg leading-none font-semibold tabular-nums">
                      {formatAmount(monthlyTotals.regular, currency, { from: defaultCurrency,
                        hide: hideBalances,
                        decimals: 0,
                      })}
                      <span className="ml-1 text-xs font-normal text-muted-foreground">
                        /mo
                      </span>
                    </p>
                  </div>
                  <div className="rounded-xl bg-muted/60 p-3">
                    <p className="text-[0.68rem] font-medium tracking-[0.1em] text-muted-foreground uppercase">
                      To debt
                    </p>
                    <p className="mt-1 font-heading text-lg leading-none font-semibold tabular-nums">
                      {formatAmount(monthlyTotals.debt, currency, { from: defaultCurrency,
                        hide: hideBalances,
                        decimals: 0,
                      })}
                      <span className="ml-1 text-xs font-normal text-muted-foreground">
                        /mo
                      </span>
                    </p>
                  </div>
                  <div className="rounded-xl bg-muted/60 p-3">
                    <p className="text-[0.68rem] font-medium tracking-[0.1em] text-muted-foreground uppercase">
                      To savings
                    </p>
                    <p className="mt-1 font-heading text-lg leading-none font-semibold tabular-nums">
                      {formatAmount(monthlyTotals.savings, currency, { from: defaultCurrency,
                        hide: hideBalances,
                        decimals: 0,
                      })}
                      <span className="ml-1 text-xs font-normal text-muted-foreground">
                        /mo
                      </span>
                    </p>
                  </div>
                </div>

                {sortedRecurring.length === 0 ? (
                  <Empty className="border border-dashed border-border">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <Repeat2Icon />
                      </EmptyMedia>
                      <EmptyTitle>No recurring payments yet</EmptyTitle>
                      <EmptyDescription>
                        Add a bill, a debt payment, or a savings transfer to
                        track it here.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                ) : (
                  <div className="flex flex-col divide-y divide-border/60">
                    {sortedRecurring.map((payment) => {
                      const KindIcon =
                        payment.kind === "debt"
                          ? CreditCardIcon
                          : payment.kind === "savings"
                            ? PiggyBankIcon
                            : payment.kind === "income"
                              ? TrendingUpIcon
                              : Repeat2Icon
                      const targetName = payment.targetAccountId
                        ? accountNames.get(payment.targetAccountId)
                        : undefined
                      const sourceName = accountNames.get(payment.accountId)
                      const route =
                        payment.kind === "income"
                          ? (targetName ??
                            (sourceName || "No account"))
                          : targetName
                            ? `${sourceName ?? "Account"} → ${targetName}`
                            : (sourceName ?? "Account")
                      const left = remainingOccurrences(payment)

                      return (
                        <div
                          key={payment.id}
                          className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-3"
                        >
                          <span
                            aria-hidden="true"
                            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground"
                          >
                            <KindIcon className="size-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-sm font-medium text-foreground">
                                {payment.name}
                              </p>
                              {payment.kind === "income" ? (
                                <Badge variant="secondary">Income</Badge>
                              ) : (
                                payment.kind !== "regular" && (
                                  <Badge variant="secondary">
                                    To {RECURRING_KIND_LABELS[payment.kind].toLowerCase()}
                                  </Badge>
                                )
                              )}
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                              {FREQUENCY_LABELS[payment.frequency]} · Next{" "}
                              {formatDateLabel(payment.nextDate)} · {route}
                              {left !== null &&
                                ` · ${left} ${left === 1 ? "payment" : "payments"} left`}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 sm:shrink-0">
                            <span className="mr-auto text-sm font-semibold tabular-nums sm:mr-1">
                              {formatAmount(payment.amount, currency, { from: defaultCurrency,
                                hide: hideBalances,
                              })}
                            </span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleRecord(payment)}
                              aria-label={`Record ${payment.name}`}
                              className="rounded-lg"
                            >
                              <CircleCheckIcon data-icon="inline-start" />
                              Record
                            </Button>
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              onClick={() => setEditTarget(payment)}
                              aria-label={`Edit ${payment.name}`}
                              title="Edit payment"
                              className="rounded-full"
                            >
                              <PencilIcon />
                            </Button>
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              onClick={() => setDeleteTarget(payment)}
                              aria-label={`Delete ${payment.name}`}
                              className="rounded-full"
                            >
                              <Trash2Icon />
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditTarget(null)
          }
        }}
      >
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
          <RecurringPaymentForm
            key={editTarget?.id ?? "edit"}
            payment={editTarget}
            onDone={() => setEditTarget(null)}
          />
        </DialogContent>
      </Dialog>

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
              Delete {deleteTarget?.name ?? "this payment"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This stops the recurring payment. Payments you already recorded
              stay in your activity. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDelete}>
              Delete payment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
