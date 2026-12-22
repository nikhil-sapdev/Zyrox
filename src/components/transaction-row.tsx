import { cn } from "@/lib/utils"
import {
  formatAmount,
  formatDateLabel,
  type CurrencyCode,
  type Transaction,
} from "@/lib/finance"
import { CategoryIcon } from "@/components/category-icon"

export function TransactionRow({
  transaction,
  accountName,
  currency,
  hideAmounts,
  className,
  onEdit,
}: {
  transaction: Transaction
  accountName?: string
  currency: CurrencyCode
  hideAmounts: boolean
  className?: string
  onEdit?: () => void
}) {
  const isIncome = transaction.type === "income"
  const meta = [transaction.category, formatDateLabel(transaction.date)]
  if (accountName) {
    meta.push(accountName)
  }

  const content = (
    <>
      <CategoryIcon category={transaction.category} type={transaction.type} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          {transaction.name}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {meta.join(" · ")}
        </p>
      </div>
      <span
        className={cn(
          "shrink-0 text-sm font-semibold tabular-nums",
          isIncome ? "text-primary" : "text-foreground"
        )}
      >
        {isIncome ? "+" : "−"}
        {formatAmount(transaction.amount, currency, { hide: hideAmounts })}
      </span>
    </>
  )

  if (onEdit) {
    return (
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${transaction.name}`}
        title="Edit transaction"
        className={cn(
          "flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-3 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          className
        )}
      >
        {content}
      </button>
    )
  }

  return (
    <div className={cn("flex items-center gap-3 py-3", className)}>
      {content}
    </div>
  )
}
