import { useState, type FormEvent } from "react"
import { PencilIcon, PlusIcon, Trash2Icon, WalletCardsIcon } from "lucide-react"
import { toast } from "sonner"

import { AccountTypeIcon } from "@/components/category-icon"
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
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useFinance } from "@/lib/finance"

const MAX_NAME_LENGTH = 30

export function AccountTypes() {
  const {
    accountTypes,
    accounts,
    addAccountType,
    renameAccountType,
    deleteAccountType,
  } = useFinance()

  const [newName, setNewName] = useState("")
  const [addError, setAddError] = useState("")
  const [renameTarget, setRenameTarget] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const [renameError, setRenameError] = useState("")
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)

  const usageCount = (id: string) =>
    accounts.filter((account) => account.type === id).length

  const validateName = (
    value: string,
    ignoreId?: string
  ): string | undefined => {
    const clean = value.trim()
    if (!clean) {
      return "Enter a type name."
    }
    if (clean.length > MAX_NAME_LENGTH) {
      return `Use ${MAX_NAME_LENGTH} characters or less.`
    }
    if (
      accountTypes.some(
        (type) =>
          type.id !== ignoreId &&
          type.name.toLowerCase() === clean.toLowerCase()
      )
    ) {
      return "That account type already exists."
    }
    return undefined
  }

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const error = validateName(newName)
    setAddError(error ?? "")
    if (error) {
      return
    }
    const clean = newName.trim()
    addAccountType(clean)
    setNewName("")
    toast.success("Account type added", { description: clean })
  }

  const openRename = (id: string, name: string) => {
    setRenameTarget(id)
    setRenameValue(name)
    setRenameError("")
  }

  const handleRename = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (renameTarget === null) {
      return
    }
    const error = validateName(renameValue, renameTarget)
    setRenameError(error ?? "")
    if (error) {
      return
    }
    const clean = renameValue.trim()
    const current = accountTypes.find((type) => type.id === renameTarget)
    if (current && clean !== current.name) {
      renameAccountType(renameTarget, clean)
      toast.success("Account type renamed", {
        description: `${current.name} is now ${clean}.`,
      })
    }
    setRenameTarget(null)
  }

  const handleDelete = () => {
    if (deleteTarget === null) {
      return
    }
    const current = accountTypes.find((type) => type.id === deleteTarget)
    deleteAccountType(deleteTarget)
    toast.success("Account type deleted", {
      description: current?.name ?? "Account type",
    })
    setDeleteTarget(null)
  }

  const deleteTargetType =
    deleteTarget !== null
      ? accountTypes.find((type) => type.id === deleteTarget)
      : undefined

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
          Customize
        </p>
        <h1 className="font-heading text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl">
          Account types
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Create and change the types you use for your accounts.
        </p>
      </section>

      <Card className="[--card-spacing:--spacing(5)]">
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle>Types</CardTitle>
            <CardDescription>
              These types show in the account form and on each account card.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          <form onSubmit={handleAdd} noValidate className="flex flex-col gap-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <Field data-invalid={Boolean(addError)} className="flex-1">
                <FieldLabel htmlFor="new-account-type" className="sr-only">
                  New account type name
                </FieldLabel>
                <Input
                  id="new-account-type"
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  placeholder="New account type name"
                  autoComplete="off"
                  maxLength={MAX_NAME_LENGTH + 10}
                  aria-invalid={addError ? true : undefined}
                />
              </Field>
              <Button type="submit" className="h-9 rounded-lg">
                <PlusIcon data-icon="inline-start" />
                Add type
              </Button>
            </div>
            {addError && <FieldError>{addError}</FieldError>}
          </form>

          <div className="flex flex-col divide-y divide-border/60 border-t border-border/60">
            {accountTypes.map((type) => {
              const used = usageCount(type.id)
              const cannotDelete = used > 0 || accountTypes.length <= 1
              const deleteHint =
                accountTypes.length <= 1
                  ? "Keep at least one account type."
                  : used > 0
                    ? `Used by ${used} ${used === 1 ? "account" : "accounts"}. Rename is fine; delete is not allowed while it is in use.`
                    : `Delete ${type.name}`

              return (
                <div
                  key={type.id}
                  className="flex items-center gap-3 py-3 first:pt-3 last:pb-0"
                >
                  <AccountTypeIcon type={type.id} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {type.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {used === 0
                        ? "Not used yet"
                        : `${used} ${used === 1 ? "account" : "accounts"}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openRename(type.id, type.name)}
                      aria-label={`Rename ${type.name}`}
                      title="Rename account type"
                      className="rounded-full"
                    >
                      <PencilIcon />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setDeleteTarget(type.id)}
                      disabled={cannotDelete}
                      aria-label={`Delete ${type.name}`}
                      title={deleteHint}
                      className="rounded-full text-destructive hover:text-destructive disabled:opacity-40"
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>

          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <WalletCardsIcon
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
            Changes save automatically and sync to your cloud account when
            signed in.
          </p>
        </CardContent>
      </Card>

      <Dialog
        open={renameTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRenameTarget(null)
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleRename} noValidate className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>Rename account type</DialogTitle>
              <DialogDescription>
                Give this account type a new name. Accounts with this type
                update too.
              </DialogDescription>
            </DialogHeader>
            <Field data-invalid={Boolean(renameError)}>
              <FieldLabel htmlFor="rename-account-type">Type name</FieldLabel>
              <Input
                id="rename-account-type"
                value={renameValue}
                onChange={(event) => setRenameValue(event.target.value)}
                autoComplete="off"
                aria-invalid={renameError ? true : undefined}
              />
              {renameError && <FieldError>{renameError}</FieldError>}
            </Field>
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" />}>
                Cancel
              </DialogClose>
              <Button type="submit">Save name</Button>
            </DialogFooter>
          </form>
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
              Delete {deleteTargetType?.name ?? "this account type"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              No accounts use this type. It will no longer show up in the
              account type list. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDelete}>
              Delete account type
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
