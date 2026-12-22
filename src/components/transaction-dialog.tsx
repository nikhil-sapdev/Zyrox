import { useState, type FormEvent } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  SUB_CATEGORIES,
  SUB_CATEGORY_ITEMS,
  accountLabel,
  formatAmount,
  toDateKey,
  useFinance,
  type Category,
  type SubCategory,
  type Transaction,
  type TransactionType,
} from "@/lib/finance"

const TYPE_ITEMS = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfer" },
]

interface FormErrors {
  name?: string
  amount?: string
  accountId?: string
  toAccountId?: string
  date?: string
}

export function TransactionForm({
  onDone,
  embedded = false,
  transaction = null,
}: {
  onDone: () => void
  embedded?: boolean
  transaction?: Transaction | null
}) {
  const { accounts, categories, addTransaction, updateTransaction, preferences } =
    useFinance()
  const isEditing = transaction !== null
  const [name, setName] = useState(transaction?.name ?? "")
  const [amount, setAmount] = useState(
    transaction ? String(transaction.amount) : ""
  )
  const [type, setType] = useState<TransactionType>(
    transaction?.type ?? "expense"
  )
  const [category, setCategory] = useState<Category>(
    transaction?.category ?? categories[0] ?? "Food"
  )
  const [accountId, setAccountId] = useState(
    transaction?.accountId ?? accounts[0]?.id ?? ""
  )
  const [toAccountId, setToAccountId] = useState(
    transaction?.toAccountId ?? ""
  )
  const [subCategory, setSubCategory] = useState<SubCategory>(
    transaction?.subCategory ?? "Need"
  )
  const [date, setDate] = useState(
    transaction?.date ?? toDateKey(new Date())
  )
  const [errors, setErrors] = useState<FormErrors>({})
  const isTransfer = type === "transfer"

  const accountItems = accounts.map((account) => ({
    value: account.id,
    label: accountLabel(account),
  }))

  const categoryItems = categories.map((value) => ({
    value,
    label: value,
  }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors: FormErrors = {}
    const trimmedName = name.trim()
    const parsedAmount = Number(amount)

    if (!trimmedName) {
      nextErrors.name = "Add a short description."
    }
    if (!amount.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = "Enter an amount greater than zero."
    }
    if (!accounts.some((account) => account.id === accountId)) {
      nextErrors.accountId = isTransfer
        ? "Choose the account to take the money from."
        : "Choose an account."
    }
    if (isTransfer) {
      if (!accounts.some((account) => account.id === toAccountId)) {
        nextErrors.toAccountId = "Choose the account to send the money to."
      } else if (toAccountId === accountId) {
        nextErrors.toAccountId = "Choose a different account."
      }
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      nextErrors.date = "Choose a date."
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    const cleanAmount = Math.round(parsedAmount * 100) / 100
    const input = {
      name: trimmedName,
      amount: cleanAmount,
      type,
      category,
      accountId,
      toAccountId: isTransfer ? toAccountId : undefined,
      subCategory: type === "expense" ? subCategory : undefined,
      date,
    }

    if (transaction) {
      updateTransaction(transaction.id, input)
      toast.success("Transaction updated", {
        description: `${trimmedName} · ${formatAmount(
          cleanAmount,
          preferences.currency,
          { from: preferences.defaultCurrency }
        )}`,
      })
    } else {
      addTransaction(input)
      toast.success("Transaction added", {
        description: `${type === "income" ? "+" : type === "expense" ? "−" : "→"}${formatAmount(
          cleanAmount,
          preferences.currency,
          { from: preferences.defaultCurrency }
        )} · ${trimmedName}`,
      })
    }

    if (embedded) {
      setName("")
      setAmount("")
      setErrors({})
      return
    }

    onDone()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {embedded ? (
        <div className="flex flex-col gap-1.5">
          <h2 className="font-heading text-2xl leading-tight font-semibold tracking-tight">
            Add a regular payment
          </h2>
          <p className="text-sm text-muted-foreground">
            Record a purchase, income, or a transfer. Your balances update
            right away.
          </p>
        </div>
      ) : (
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit transaction" : "Add transaction"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Change the details. Your balances update right away."
              : "Record a purchase, income, or a transfer. Your balances update right away."}
          </DialogDescription>
        </DialogHeader>
      )}

      <FieldGroup className="grid grid-cols-2 gap-4">
        <Field data-invalid={Boolean(errors.name)} className="col-span-2">
          <FieldLabel htmlFor="txn-name">Description</FieldLabel>
          <Input
            id="txn-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Grocery run"
            autoComplete="off"
            aria-invalid={errors.name ? true : undefined}
          />
          {errors.name && <FieldError>{errors.name}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.amount)}>
          <FieldLabel htmlFor="txn-amount">Amount</FieldLabel>
          <Input
            id="txn-amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0.00"
            aria-invalid={errors.amount ? true : undefined}
          />
          {errors.amount && <FieldError>{errors.amount}</FieldError>}
        </Field>

        <Field>
          <FieldLabel htmlFor="txn-type">Type</FieldLabel>
          <Select
            items={TYPE_ITEMS}
            value={type}
            onValueChange={(value) => {
              if (
                value === "income" ||
                value === "expense" ||
                value === "transfer"
              ) {
                setType(value)
              }
            }}
          >
            <SelectTrigger id="txn-type" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {TYPE_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        <Field data-invalid={Boolean(errors.accountId)}>
          <FieldLabel htmlFor="txn-account">
            {isTransfer ? "Account from" : "Account"}
          </FieldLabel>
          <Select
            items={accountItems}
            value={accountId}
            onValueChange={(value) => {
              if (typeof value === "string") {
                setAccountId(value)
              }
            }}
          >
            <SelectTrigger
              id="txn-account"
              className="w-full"
              aria-invalid={errors.accountId ? true : undefined}
            >
              <SelectValue placeholder="Choose account" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {accountItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {errors.accountId && <FieldError>{errors.accountId}</FieldError>}
        </Field>

        {isTransfer && (
          <Field data-invalid={Boolean(errors.toAccountId)}>
            <FieldLabel htmlFor="txn-to-account">Account to</FieldLabel>
            <Select
              items={accountItems}
              value={toAccountId}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  setToAccountId(value)
                }
              }}
            >
              <SelectTrigger
                id="txn-to-account"
                className="w-full"
                aria-invalid={errors.toAccountId ? true : undefined}
              >
                <SelectValue placeholder="Choose account" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {accountItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            {errors.toAccountId && (
              <FieldError>{errors.toAccountId}</FieldError>
            )}
          </Field>
        )}

        <Field>
          <FieldLabel htmlFor="txn-category">Category</FieldLabel>
          <Select
            items={categoryItems}
            value={category}
            onValueChange={(value) => {
              if (typeof value === "string" && categories.includes(value)) {
                setCategory(value)
              }
            }}
          >
            <SelectTrigger id="txn-category" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {categoryItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        {type === "expense" && (
          <Field>
            <FieldLabel htmlFor="txn-sub-category">Sub-category</FieldLabel>
            <Select
              items={SUB_CATEGORY_ITEMS}
              value={subCategory}
              onValueChange={(value) => {
                if (
                  typeof value === "string" &&
                  (SUB_CATEGORIES as readonly string[]).includes(value)
                ) {
                  setSubCategory(value as SubCategory)
                }
              }}
            >
              <SelectTrigger id="txn-sub-category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {SUB_CATEGORY_ITEMS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        )}

        <Field data-invalid={Boolean(errors.date)}>
          <FieldLabel htmlFor="txn-date">Date</FieldLabel>
          <Input
            id="txn-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            aria-invalid={errors.date ? true : undefined}
          />
          {errors.date && <FieldError>{errors.date}</FieldError>}
        </Field>
      </FieldGroup>

      {embedded ? (
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="submit">Add payment</Button>
        </div>
      ) : (
        <DialogFooter>
          <DialogClose
            render={<Button type="button" variant="outline" />}
          >
            Cancel
          </DialogClose>
          <Button type="submit">
            {isEditing ? "Save changes" : "Add transaction"}
          </Button>
        </DialogFooter>
      )}
    </form>
  )
}

export function TransactionDialog({
  open,
  onOpenChange,
  transaction = null,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  transaction?: Transaction | null
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <TransactionForm
          key={transaction?.id ?? "new"}
          transaction={transaction}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
