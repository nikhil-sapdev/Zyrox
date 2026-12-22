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
  CATEGORIES,
  CATEGORY_ITEMS,
  formatAmount,
  useFinance,
  type Category,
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
}: {
  onDone: () => void
  embedded?: boolean
}) {
  const { accounts, addTransaction, preferences } = useFinance()
  const [name, setName] = useState("")
  const [amount, setAmount] = useState("")
  const [type, setType] = useState<TransactionType>("expense")
  const [category, setCategory] = useState<Category>("Food")
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "")
  const [errors, setErrors] = useState<FormErrors>({})

  const accountItems = accounts.map((account) => ({
    value: account.id,
    label: `${account.name} · ${account.last4}`,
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

    addTransaction({
      name: trimmedName,
      amount: cleanAmount,
      type,
      category,
      accountId,
    })

    toast.success("Transaction added", {
      description: `${type === "income" ? "+" : "−"}${formatAmount(
        cleanAmount,
        preferences.currency
      )} · ${trimmedName}`,
    })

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
          <DialogTitle>Add transaction</DialogTitle>
          <DialogDescription>
            Record a purchase or some money coming in. Your balances update
            right away.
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
            items={CATEGORY_ITEMS}
            value={category}
            onValueChange={(value) => {
              if (
                typeof value === "string" &&
                (CATEGORIES as readonly string[]).includes(value)
              ) {
                setCategory(value as Category)
              }
            }}
          >
            <SelectTrigger id="txn-category" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {CATEGORY_ITEMS.map((item) => (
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
          <Button type="submit">Add transaction</Button>
        </DialogFooter>
      )}
    </form>
  )
}

export function TransactionDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <TransactionForm onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
