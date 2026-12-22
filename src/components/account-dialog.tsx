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
  ACCOUNT_TYPES,
  ACCOUNT_TYPE_ITEMS,
  useFinance,
  type Account,
  type AccountType,
} from "@/lib/finance"

interface FormErrors {
  name?: string
  balance?: string
}

function AccountForm({
  account,
  onDone,
}: {
  account: Account | null
  onDone: () => void
}) {
  const { addAccount, updateAccount } = useFinance()
  const [name, setName] = useState(account?.name ?? "")
  const [institution, setInstitution] = useState(account?.institution ?? "")
  const [type, setType] = useState<AccountType>(account?.type ?? "checking")
  const [balance, setBalance] = useState(
    account ? String(account.balance) : ""
  )
  const [errors, setErrors] = useState<FormErrors>({})
  const isEditing = account !== null

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors: FormErrors = {}
    const trimmedName = name.trim()
    const parsedBalance = Number(balance)

    if (!trimmedName) {
      nextErrors.name = "Give this account a name."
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
      institution,
      type,
      balance: Math.round(parsedBalance * 100) / 100,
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

        <Field>
          <FieldLabel htmlFor="account-institution">Bank or provider</FieldLabel>
          <Input
            id="account-institution"
            value={institution}
            onChange={(event) => setInstitution(event.target.value)}
            placeholder="e.g. Northbank"
            autoComplete="off"
          />
          <FieldDescription>Optional. Shown under the account name.</FieldDescription>
        </Field>

        <FieldGroup className="grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel htmlFor="account-type">Type</FieldLabel>
            <Select
              items={ACCOUNT_TYPE_ITEMS}
              value={type}
              onValueChange={(value) => {
                if (
                  typeof value === "string" &&
                  (ACCOUNT_TYPES as readonly string[]).includes(value)
                ) {
                  setType(value as AccountType)
                }
              }}
            >
              <SelectTrigger id="account-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {ACCOUNT_TYPE_ITEMS.map((item) => (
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
