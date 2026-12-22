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
  SUB_CATEGORIES,
  SUB_CATEGORY_ITEMS,
  accountLabel,
  formatAmount,
  lastDateFromRemaining,
  toDateKey,
  useFinance,
  type Category,
  type RecurringFrequency,
  type RecurringKind,
  type RecurringPayment,
  type SubCategory,
} from "@/lib/finance"

interface FormErrors {
  name?: string
  amount?: string
  accountId?: string
  targetAccountId?: string
  nextDate?: string
  endDate?: string
  remaining?: string
}

type EndMode = "none" | "date" | "remaining"

const NO_ACCOUNT_VALUE = "__no_account__"
const NO_ACCOUNT_ITEM = { value: NO_ACCOUNT_VALUE, label: "No account" }

const END_MODE_ITEMS = [
  { value: "none", label: "No end date" },
  { value: "date", label: "Enter last date" },
  { value: "remaining", label: "Enter remaining number" },
]

export function RecurringPaymentForm({
  payment = null,
  onDone,
}: {
  payment?: RecurringPayment | null
  onDone?: () => void
}) {
  const {
    accounts,
    categories,
    addRecurringPayment,
    updateRecurringPayment,
    preferences,
  } = useFinance()
  const isEditing = payment !== null
  const [name, setName] = useState(payment?.name ?? "")
  const [amount, setAmount] = useState(
    payment ? String(payment.amount) : ""
  )
  const [category, setCategory] = useState<Category>(
    payment?.category ??
      (categories.includes("Home") ? "Home" : (categories[0] ?? "Home"))
  )
  const [accountId, setAccountId] = useState(
    payment?.accountId ?? accounts[0]?.id ?? ""
  )
  const [kind, setKind] = useState<RecurringKind>(
    payment?.kind ?? "regular"
  )
  const [subCategory, setSubCategory] = useState<SubCategory>(
    payment?.subCategory ?? "Need"
  )
  const [targetAccountId, setTargetAccountId] = useState(
    payment?.targetAccountId ?? ""
  )
  const [frequency, setFrequency] = useState<RecurringFrequency>(
    payment?.frequency ?? "monthly"
  )
  const [nextDate, setNextDate] = useState(
    payment?.nextDate ?? toDateKey(new Date())
  )
  const [endMode, setEndMode] = useState<EndMode>(
    payment?.endDate ? "date" : "none"
  )
  const [endDate, setEndDate] = useState(payment?.endDate ?? "")
  const [remaining, setRemaining] = useState("")
  const [errors, setErrors] = useState<FormErrors>({})
  const hasAccounts = accounts.length > 0
  const remainingUnit =
    frequency === "weekly"
      ? "weeks"
      : frequency === "monthly"
        ? "months"
        : "years"

  const accountItems = accounts.map((account) => ({
    value: account.id,
    label: accountLabel(account),
  }))

  const payFromItems =
    kind === "income" ? [NO_ACCOUNT_ITEM, ...accountItems] : accountItems

  const categoryItems = categories.map((value) => ({
    value,
    label: value,
  }))

  const handleKindChange = (next: RecurringKind) => {
    setKind(next)
    if (next === "income") {
      const incomeCategory = categories.includes("Salary")
        ? "Salary"
        : (categories[0] ?? "Salary")
      setCategory(incomeCategory)
      setTargetAccountId("")
      return
    }
    if (!accountId) {
      setAccountId(accounts[0]?.id ?? "")
    }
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
    if (
      kind !== "income" &&
      !accounts.some((account) => account.id === accountId)
    ) {
      nextErrors.accountId = "Choose an account."
    }
    if (
      (kind === "debt" || kind === "savings") &&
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

    let resolvedEndDate: string | undefined
    if (endMode === "date") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
        nextErrors.endDate = "Choose the last payment date."
      } else if (
        /^\d{4}-\d{2}-\d{2}$/.test(nextDate) &&
        endDate < nextDate
      ) {
        nextErrors.endDate =
          "The last date must be on or after the next payment date."
      } else {
        resolvedEndDate = endDate
      }
    } else if (endMode === "remaining") {
      const parsedRemaining = Number(remaining)
      if (
        !remaining.trim() ||
        !Number.isInteger(parsedRemaining) ||
        parsedRemaining < 1
      ) {
        nextErrors.remaining = `Enter 1 or more ${remainingUnit}.`
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
        resolvedEndDate = lastDateFromRemaining(
          nextDate,
          frequency,
          parsedRemaining
        )
      }
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    const cleanAmount = Math.round(parsedAmount * 100) / 100
    const input = {
      name: trimmedName,
      amount: cleanAmount,
      accountId,
      category,
      kind,
      subCategory: kind === "income" ? undefined : subCategory,
      targetAccountId:
        kind === "debt" || kind === "savings" || kind === "income"
          ? targetAccountId || undefined
          : undefined,
      frequency,
      nextDate,
      endDate: resolvedEndDate,
    }
    const description = `${trimmedName} · ${formatAmount(
      cleanAmount,
      preferences.currency,
      { from: preferences.defaultCurrency }
    )} ${FREQUENCY_LABELS[frequency].toLowerCase()}${
      resolvedEndDate ? ` · ends ${resolvedEndDate}` : ""
    }`

    if (payment) {
      updateRecurringPayment(payment.id, input)
      toast.success("Recurring payment updated", { description })
      onDone?.()
      return
    }

    addRecurringPayment(input)
    toast.success("Recurring payment added", { description })

    setName("")
    setAmount("")
    setEndMode("none")
    setEndDate("")
    setRemaining("")
    setErrors({})
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <h2 className="font-heading text-2xl leading-tight font-semibold tracking-tight">
          {isEditing ? "Edit recurring payment" : "Add a recurring payment"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {isEditing
            ? "Change the details of this repeating payment."
            : "Set up a bill, a debt payment, a savings transfer, or income that repeats on its own."}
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
          <FieldLabel htmlFor="rec-account">
            Pay from{kind === "income" ? " (optional)" : ""}
          </FieldLabel>
          <Select
            items={payFromItems}
            value={
              kind === "income"
                ? accountId || NO_ACCOUNT_VALUE
                : accountId
            }
            onValueChange={(value) => {
              if (typeof value === "string") {
                setAccountId(value === NO_ACCOUNT_VALUE ? "" : value)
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
                {payFromItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {errors.accountId && <FieldError>{errors.accountId}</FieldError>}
        </Field>

        {kind === "income" && (
          <Field data-invalid={Boolean(errors.targetAccountId)}>
            <FieldLabel htmlFor="rec-income-account">Income goes to</FieldLabel>
            <Select
              items={payFromItems}
              value={targetAccountId || NO_ACCOUNT_VALUE}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  setTargetAccountId(
                    value === NO_ACCOUNT_VALUE ? "" : value
                  )
                }
              }}
            >
              <SelectTrigger
                id="rec-income-account"
                className="w-full"
                aria-invalid={errors.targetAccountId ? true : undefined}
              >
                <SelectValue placeholder="Choose account" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {payFromItems.map((item) => (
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
          <FieldLabel htmlFor="rec-end-mode">Ends</FieldLabel>
          <Select
            items={END_MODE_ITEMS}
            value={endMode}
            onValueChange={(value) => {
              if (value === "none" || value === "date" || value === "remaining") {
                setEndMode(value)
              }
            }}
          >
            <SelectTrigger id="rec-end-mode" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {END_MODE_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        {endMode === "date" && (
          <Field data-invalid={Boolean(errors.endDate)}>
            <FieldLabel htmlFor="rec-end-date">Last payment date</FieldLabel>
            <Input
              id="rec-end-date"
              type="date"
              min={nextDate}
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              aria-invalid={errors.endDate ? true : undefined}
            />
            {errors.endDate && <FieldError>{errors.endDate}</FieldError>}
          </Field>
        )}

        {endMode === "remaining" && (
          <Field data-invalid={Boolean(errors.remaining)}>
            <FieldLabel htmlFor="rec-remaining">
              Remaining {remainingUnit}
            </FieldLabel>
            <Input
              id="rec-remaining"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={remaining}
              onChange={(event) => setRemaining(event.target.value)}
              placeholder="e.g. 12"
              aria-invalid={errors.remaining ? true : undefined}
            />
            <FieldDescription>
              Number of {remainingUnit} to pay, starting from the next payment
              date.
            </FieldDescription>
            {errors.remaining && <FieldError>{errors.remaining}</FieldError>}
          </Field>
        )}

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

        {(kind === "regular" || kind === "income") && (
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

        {kind !== "income" && (
          <Field>
            <FieldLabel htmlFor="rec-sub-category">Sub-category</FieldLabel>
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
              <SelectTrigger id="rec-sub-category" className="w-full">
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

        {(kind === "debt" || kind === "savings") && (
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
          {isEditing ? "Save changes" : "Add recurring payment"}
        </Button>
      </div>
    </form>
  )
}
