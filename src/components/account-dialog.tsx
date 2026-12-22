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
  useFinance,
  type Account,
  type AccountType,
} from "@/lib/finance"

interface FormErrors {
  name?: string
  last4?: string
  balance?: string
}

function AccountForm({
  account,
  onDone,
}: {
  account: Account | null
  onDone: () => void
}) {
  const { accountTypes, addAccount, updateAccount } = useFinance()
  const [name, setName] = useState(account?.name ?? "")
  const [last4, setLast4] = useState(account?.last4 ?? "")
  const [type, setType] = useState<AccountType>(
    account?.type ?? accountTypes[0]?.id ?? ""
  )
  const [balance, setBalance] = useState(
    account ? String(account.balance) : ""
  )
  const [errors, setErrors] = useState<FormErrors>({})
  const isEditing = account !== null
  const typeItems = accountTypes.map((item) => ({
    value: item.id,
    label: item.name,
  }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors: FormErrors = {}
    const trimmedName = name.trim()
    const parsedBalance = Number(balance)

    if (!trimmedName) {
      nextErrors.name = "Give this account a name."
    }
    if (!/^\d{4}$/.test(last4)) {
      nextErrors.last4 = "Enter the last 4 digits of the account number."
    }
    if (!balance.trim() || !Number.isFinite(parsedBalance)) {
      nextErrors.balance = "Enter a balance. Use 0 if it is empty."
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    const input = {
      name: trimmedName,
      type,
      balance: Math.round(parsedBalance * 100) / 100,
      last4,
    }

    if (account) {
      updateAccount(account.id, input)
      toast.success("Account updated", {
        description: `${trimmedName} is up to date.`,
      })
    } else {
      addAccount(input)
      toast.success("Account added", {
        description: `${trimmedName} is now part of your overview.`,
      })
    }

    onDone()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{isEditing ? "Edit account" : "Add account"}</DialogTitle>
        <DialogDescription>
          {isEditing
            ? "Update the details for this account."
            : "Add a balance to see it in your overview and total."}
        </DialogDescription>
      </DialogHeader>

      <FieldGroup>
        <Field data-invalid={Boolean(errors.name)}>
          <FieldLabel htmlFor="account-name">Account name</FieldLabel>
          <Input
            id="account-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Holiday Savings"
            autoComplete="off"
            aria-invalid={errors.name ? true : undefined}
          />
          {errors.name && <FieldError>{errors.name}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.last4)}>
          <FieldLabel htmlFor="account-last4">
            Account number (last 4 digits)
          </FieldLabel>
          <Input
            id="account-last4"
            value={last4}
            onChange={(event) =>
              setLast4(event.target.value.replace(/\D/g, "").slice(0, 4))
            }
            placeholder="e.g. 4821"
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
            aria-invalid={errors.last4 ? true : undefined}
          />
          <FieldDescription>
            Enter only the last 4 digits of the account number.
          </FieldDescription>
          {errors.last4 && <FieldError>{errors.last4}</FieldError>}
        </Field>

        <FieldGroup className="grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel htmlFor="account-type">Type</FieldLabel>
            <Select
              items={typeItems}
              value={type}
              onValueChange={(value) => {
                if (
                  typeof value === "string" &&
                  accountTypes.some((item) => item.id === value)
                ) {
                  setType(value)
                }
              }}
            >
              <SelectTrigger id="account-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {typeItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field data-invalid={Boolean(errors.balance)}>
            <FieldLabel htmlFor="account-balance">Current balance</FieldLabel>
            <Input
              id="account-balance"
              type="number"
              inputMode="decimal"
              step="0.01"
              value={balance}
              onChange={(event) => setBalance(event.target.value)}
              placeholder="0.00"
              aria-invalid={errors.balance ? true : undefined}
            />
            {errors.balance && <FieldError>{errors.balance}</FieldError>}
          </Field>
        </FieldGroup>

        <FieldDescription>
          Use a minus sign for money you owe, such as a credit card balance.
        </FieldDescription>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>
          Cancel
        </DialogClose>
        <Button type="submit">
          {isEditing ? "Save changes" : "Add account"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function AccountDialog({
  open,
  onOpenChange,
  account,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  account: Account | null
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <AccountForm
          key={account?.id ?? "new-account"}
          account={account}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
