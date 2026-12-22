import { PencilIcon, Trash2Icon } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  formatAmount,
  formatDateLabel,
  type CurrencyCode,
  type Transaction,
} from "@/lib/finance"
import { CategoryIcon } from "@/components/category-icon"
import { Button } from "@/components/ui/button"

export function TransactionRow({
  transaction,
  accountName,
  toAccountName,
  currency,
  defaultCurrency = "USD",
  hideAmounts,
  className,
  onEdit,
  onDelete,
  selected,
  onSelectChange,
}: {
  transaction: Transaction
  accountName?: string
  toAccountName?: string
  currency: CurrencyCode
  defaultCurrency?: CurrencyCode
  hideAmounts: boolean
  className?: string
  onEdit?: () => void
  onDelete?: () => void
  selected?: boolean
  onSelectChange?: (selected: boolean) => void
}) {
  const isIncome = transaction.type === "income"
  const isTransfer = transaction.type === "transfer"
  const meta = [transaction.category, formatDateLabel(transaction.date)]
  if (accountName) {
    meta.push(
      isTransfer
        ? `${accountName}${toAccountName ? ` → ${toAccountName}` : ""}`
        : accountName
    )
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
          isIncome
            ? "text-emerald-600 dark:text-emerald-400"
            : isTransfer
              ? "text-foreground"
              : "text-red-600 dark:text-red-400"
        )}
      >
        {isIncome ? "+" : isTransfer ? "" : "−"}
        {formatAmount(transaction.amount, currency, { hide: hideAmounts, from: defaultCurrency })}
      </span>
    </>
  )

  return (
    <div className={cn("flex items-center gap-2 py-3", className)}>
      {onSelectChange && (
        <input
          type="checkbox"
          checked={Boolean(selected)}
          onChange={(event) => onSelectChange(event.target.checked)}
          aria-label={`Select ${transaction.name}`}
          className="size-4 shrink-0 cursor-pointer accent-primary"
        />
      )}
      {onEdit ? (
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${transaction.name}`}
          title="Edit transaction"
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {content}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3 px-2 py-1.5">
          {content}
        </div>
      )}
      {(onEdit || onDelete) && (
        <div className="flex shrink-0 items-center gap-0.5">
          {onEdit && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onEdit}
              aria-label={`Edit ${transaction.name}`}
              title="Edit transaction"
              className="rounded-full"
            >
              <PencilIcon />
            </Button>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onDelete}
              aria-label={`Delete ${transaction.name}`}
              title="Delete transaction"
              className="rounded-full"
            >
              <Trash2Icon />
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
