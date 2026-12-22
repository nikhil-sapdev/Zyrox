import { useState, type FormEvent } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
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
  FREQUENCY_ITEMS,
  FREQUENCY_LABELS,
  RECURRING_KINDS,
  RECURRING_KIND_ITEMS,
  formatAmount,
  toDateKey,
  useFinance,
  type Category,
  type RecurringFrequency,
  type RecurringKind,
} from "@/lib/finance"

interface FormErrors {
  name?: string
  amount?: string
  accountId?: string
  targetAccountId?: string
  nextDate?: string
}

export function RecurringPaymentForm() {
  const { accounts, categories, addRecurringPayment, preferences } =
    useFinance()
  const [name, setName] = useState("")
  const [amount, setAmount] = useState("")
  const [category, setCategory] = useState<Category>(
    categories.includes("Home") ? "Home" : (categories[0] ?? "Home")
  )
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "")
  const [kind, setKind] = useState<RecurringKind>("regular")
  const [targetAccountId, setTargetAccountId] = useState("")
  const [frequency, setFrequency] =
    useState<RecurringFrequency>("monthly")
  const [nextDate, setNextDate] = useState(() => toDateKey(new Date()))
  const [errors, setErrors] = useState<FormErrors>({})
  const hasAccounts = accounts.length > 0

  const accountItems = accounts.map((account) => ({
    value: account.id,
    label: `${account.name} · ${account.last4}`,
  }))

  const categoryItems = categories.map((value) => ({
    value,
    label: value,
  }))

  const handleKindChange = (next: RecurringKind) => {
    setKind(next)
    if (next === "debt") {
      setCategory("Debt")
      setTargetAccountId(
        accounts.find((account) => account.type === "credit")?.id ??
          accounts.find((account) => account.id !== accountId)?.id ??
          ""
      )
    } else if (next === "savings") {
      setCategory("Savings")
      setTargetAccountId(
        accounts.find((account) => account.type === "savings")?.id ??
          accounts.find((account) => account.id !== accountId)?.id ??
          ""
      )
    } else {
      if (category === "Debt" || category === "Savings") {
        setCategory("Home")
      }
      setTargetAccountId("")
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors: FormErrors = {}
    const trimmedName = name.trim()
    const parsedAmount = Number(amount)

    if (!trimmedName) {
      nextErrors.name = "Give this payment a name."
    }
    if (!amount.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = "Enter an amount greater than zero."
    }
    if (!accounts.some((account) => account.id === accountId)) {
      nextErrors.accountId = "Choose an account."
    }
    if (
      kind !== "regular" &&
      !accounts.some((account) => account.id === targetAccountId)
    ) {
      nextErrors.targetAccountId =
        kind === "debt"
          ? "Choose the debt account."
          : "Choose the savings account."
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
      nextErrors.nextDate = "Choose the next payment date."
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    const cleanAmount = Math.round(parsedAmount * 100) / 100

    addRecurringPayment({
      name: trimmedName,
      amount: cleanAmount,
      accountId,
      category,
      kind,
      targetAccountId: kind === "regular" ? undefined : targetAccountId,
      frequency,
      nextDate,
    })

    toast.success("Recurring payment added", {
      description: `${trimmedName} · ${formatAmount(
        cleanAmount,
        preferences.currency
      )} ${FREQUENCY_LABELS[frequency].toLowerCase()}`,
    })

    setName("")
    setAmount("")
    setErrors({})
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <h2 className="font-heading text-2xl leading-tight font-semibold tracking-tight">
          Add a recurring payment
        </h2>
        <p className="text-sm text-muted-foreground">
          Set up a bill, a debt payment, or a savings transfer that repeats on
          its own.
        </p>
      </div>

      {!hasAccounts && (
        <FieldDescription>
          Add an account first to set up recurring payments.
        </FieldDescription>
      )}

      <FieldGroup className="grid grid-cols-2 gap-4">
        <Field data-invalid={Boolean(errors.name)} className="col-span-2">
          <FieldLabel htmlFor="rec-name">Name</FieldLabel>
          <Input
            id="rec-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Car loan payment"
            autoComplete="off"
            aria-invalid={errors.name ? true : undefined}
          />
          {errors.name && <FieldError>{errors.name}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.amount)}>
          <FieldLabel htmlFor="rec-amount">Amount</FieldLabel>
          <Input
            id="rec-amount"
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

        <Field data-invalid={Boolean(errors.nextDate)}>
          <FieldLabel htmlFor="rec-next-date">Next payment date</FieldLabel>
          <Input
            id="rec-next-date"
            type="date"
            value={nextDate}
            onChange={(event) => setNextDate(event.target.value)}
            aria-invalid={errors.nextDate ? true : undefined}
          />
          {errors.nextDate && <FieldError>{errors.nextDate}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.accountId)}>
          <FieldLabel htmlFor="rec-account">Pay from</FieldLabel>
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
              id="rec-account"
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
          <FieldLabel htmlFor="rec-frequency">Frequency</FieldLabel>
          <Select
            items={FREQUENCY_ITEMS}
            value={frequency}
            onValueChange={(value) => {
              if (
                typeof value === "string" &&
                value !== "weekly" &&
                value !== "monthly" &&
                value !== "yearly"
              ) {
                return
              }
              if (
                value === "weekly" ||
                value === "monthly" ||
                value === "yearly"
              ) {
                setFrequency(value)
              }
            }}
          >
            <SelectTrigger id="rec-frequency" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {FREQUENCY_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel htmlFor="rec-kind">Goes to</FieldLabel>
          <Select
            items={RECURRING_KIND_ITEMS}
            value={kind}
            onValueChange={(value) => {
              if (
                typeof value === "string" &&
                (RECURRING_KINDS as readonly string[]).includes(value)
              ) {
                handleKindChange(value as RecurringKind)
              }
            }}
          >
            <SelectTrigger id="rec-kind" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {RECURRING_KIND_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        {kind === "regular" && (
          <Field>
            <FieldLabel htmlFor="rec-category">Category</FieldLabel>
            <Select
              items={categoryItems}
              value={category}
              onValueChange={(value) => {
                if (typeof value === "string" && categories.includes(value)) {
                  setCategory(value)
                }
              }}
            >
              <SelectTrigger id="rec-category" className="w-full">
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
        )}

        {kind !== "regular" && (
          <Field
            data-invalid={Boolean(errors.targetAccountId)}
            className={kind === "savings" ? "" : "col-span-2"}
          >
            <FieldLabel htmlFor="rec-target">
              {kind === "debt" ? "Debt account" : "Savings account"}
            </FieldLabel>
            <Select
              items={accountItems}
              value={targetAccountId}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  setTargetAccountId(value)
                }
              }}
            >
              <SelectTrigger
                id="rec-target"
                className="w-full"
                aria-invalid={errors.targetAccountId ? true : undefined}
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
            {errors.targetAccountId && (
              <FieldError>{errors.targetAccountId}</FieldError>
            )}
          </Field>
        )}
      </FieldGroup>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button type="submit" disabled={!hasAccounts}>
          Add recurring payment
        </Button>
      </div>
    </form>
  )
}
