import { useState, type FormEvent } from "react"
import { PencilIcon, PlusIcon, TagsIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { CategoryIcon } from "@/components/category-icon"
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

export function Categories() {
  const {
    categories,
    transactions,
    recurringPayments,
    addCategory,
    renameCategory,
    deleteCategory,
  } = useFinance()

  const [newName, setNewName] = useState("")
  const [addError, setAddError] = useState("")
  const [renameTarget, setRenameTarget] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const [renameError, setRenameError] = useState("")
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)

  const usageCount = (name: string) =>
    transactions.filter((transaction) => transaction.category === name).length +
    recurringPayments.filter((payment) => payment.category === name).length

  const validateName = (
    value: string,
    ignoreName?: string
  ): string | undefined => {
    const clean = value.trim()
    if (!clean) {
      return "Enter a category name."
    }
    if (clean.length > MAX_NAME_LENGTH) {
      return `Use ${MAX_NAME_LENGTH} characters or less.`
    }
    if (
      categories.some(
        (category) =>
          category !== ignoreName &&
          category.toLowerCase() === clean.toLowerCase()
      )
    ) {
      return "That category already exists."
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
    addCategory(clean)
    setNewName("")
    toast.success("Category added", { description: clean })
  }

  const openRename = (name: string) => {
    setRenameTarget(name)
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
    if (clean !== renameTarget) {
      renameCategory(renameTarget, clean)
      toast.success("Category renamed", {
        description: `${renameTarget} is now ${clean}.`,
      })
    }
    setRenameTarget(null)
  }

  const handleDelete = () => {
    if (deleteTarget === null) {
      return
    }
    deleteCategory(deleteTarget)
    toast.success("Category deleted", { description: deleteTarget })
    setDeleteTarget(null)
  }

  const renameUsage =
    renameTarget !== null ? usageCount(renameTarget) : 0

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
          Customize
        </p>
        <h1 className="font-heading text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl">
          Customize
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Make Zyrox work your way. Add, rename, or remove categories.
        </p>
      </section>

      <Card className="[--card-spacing:--spacing(5)]">
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle>Categories</CardTitle>
            <CardDescription>
              Use these categories when you record regular or recurring
              payments.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          <form onSubmit={handleAdd} noValidate className="flex flex-col gap-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <Field data-invalid={Boolean(addError)} className="flex-1">
                <FieldLabel htmlFor="new-category" className="sr-only">
                  New category name
                </FieldLabel>
                <Input
                  id="new-category"
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  placeholder="New category name"
                  autoComplete="off"
                  maxLength={MAX_NAME_LENGTH + 10}
                  aria-invalid={addError ? true : undefined}
                />
              </Field>
              <Button type="submit" className="h-9 rounded-lg">
                <PlusIcon data-icon="inline-start" />
                Add category
              </Button>
            </div>
            {addError && <FieldError>{addError}</FieldError>}
          </form>

          <div className="flex flex-col divide-y divide-border/60 border-t border-border/60">
            {categories.map((category) => {
              const used = usageCount(category)
              const cannotDelete = used > 0 || categories.length <= 1
              const deleteHint =
                categories.length <= 1
                  ? "Keep at least one category."
                  : used > 0
                    ? `Used by ${used} ${used === 1 ? "record" : "records"}. Rename is fine; delete is not allowed while it is in use.`
                    : `Delete ${category}`

              return (
                <div
                  key={category}
                  className="flex items-center gap-3 py-3 first:pt-3 last:pb-0"
                >
                  <CategoryIcon category={category} type="expense" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {category}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {used === 0
                        ? "Not used yet"
                        : `${used} ${used === 1 ? "record" : "records"}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openRename(category)}
                      aria-label={`Rename ${category}`}
                      title="Rename category"
                      className="rounded-full"
                    >
                      <PencilIcon />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setDeleteTarget(category)}
                      disabled={cannotDelete}
                      aria-label={`Delete ${category}`}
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
            <TagsIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Custom categories use a tag icon. Built-in categories keep their own
            icon.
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
              <DialogTitle>Rename category</DialogTitle>
              <DialogDescription>
                {renameUsage > 0
                  ? `${renameUsage} ${renameUsage === 1 ? "record uses" : "records use"} this category. Their category name updates too.`
                  : "Give this category a new name."}
              </DialogDescription>
            </DialogHeader>
            <Field data-invalid={Boolean(renameError)}>
              <FieldLabel htmlFor="rename-category">Category name</FieldLabel>
              <Input
                id="rename-category"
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
              Delete {deleteTarget ?? "this category"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              No records use this category. It will no longer show up in the
              category list. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDelete}>
              Delete category
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
