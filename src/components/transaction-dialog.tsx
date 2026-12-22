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
  formatAmount,
  useFinance,
  type Category,
  type Transaction,
  type TransactionType,
} from "@/lib/finance"

const TYPE_ITEMS = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
]

interface FormErrors {
  name?: string
  amount?: string
  accountId?: string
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
  const [errors, setErrors] = useState<FormErrors>({})

  const accountItems = accounts.map((account) => ({
    value: account.id,
    label: `${account.name} · ${account.last4}`,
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
      nextErrors.accountId = "Choose an account."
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
    }

    if (transaction) {
      updateTransaction(transaction.id, input)
      toast.success("Transaction updated", {
        description: `${trimmedName} · ${formatAmount(
          cleanAmount,
          preferences.currency
        )}`,
      })
    } else {
      addTransaction(input)
      toast.success("Transaction added", {
        description: `${type === "income" ? "+" : "−"}${formatAmount(
          cleanAmount,
          preferences.currency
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
            Record a purchase or some money coming in. Your balances update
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
              : "Record a purchase or some money coming in. Your balances update right away."}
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
              if (value === "income" || value === "expense") {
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
          <FieldLabel htmlFor="txn-account">Account</FieldLabel>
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
