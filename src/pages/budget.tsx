import { type FocusEvent } from "react"
import { WalletIcon } from "lucide-react"
import { toast } from "sonner"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useFinance } from "@/lib/finance"

export function Budget() {
  const {
    monthlyBudget,
    budgetGroups,
    preferences,
    updateMonthlyBudget,
    updateBudgetGroups,
  } = useFinance()

  const { defaultCurrency } = preferences

  const handleTotalBlur = (event: FocusEvent<HTMLInputElement>) => {
    const value = Number(event.target.value)
    if (!Number.isFinite(value) || value < 0) {
      event.target.value = String(monthlyBudget)
      return
    }
    updateMonthlyBudget(value)
    toast.success("Monthly budget updated")
  }

  const handleGroupBudgetChange = (index: number, value: string) => {
    const parsed = Number(value)
    const next = budgetGroups.map((group, i) =>
      i === index
        ? { ...group, budget: Number.isFinite(parsed) ? parsed : group.budget }
        : group
    )
    updateBudgetGroups(next)
  }

  const formatGroupCategories = (categories: string[]) =>
    categories.length === 0 ? "No categories" : categories.join(", ")

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
          Customize
        </p>
        <h1 className="font-heading text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl">
          Budget limits
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Set your monthly budget and the limit for each group.
        </p>
      </section>

      <Card className="[--card-spacing:--spacing(5)]">
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle>Monthly budget</CardTitle>
            <CardDescription>
              Total amount you plan to spend this month.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Field>
            <FieldLabel htmlFor="monthly-budget">Monthly budget ({defaultCurrency})</FieldLabel>
            <Input
              id="monthly-budget"
              type="number"
              min={0}
              step="0.01"
              key={monthlyBudget}
              defaultValue={monthlyBudget}
              onBlur={handleTotalBlur}
            />
          </Field>
        </CardContent>
      </Card>

      <Card className="[--card-spacing:--spacing(5)]">
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle>Budget groups</CardTitle>
            <CardDescription>
              Limits for each group of categories.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {budgetGroups.map((group, index) => (
            <div
              key={group.name}
              className="flex flex-col gap-2 rounded-xl border border-border/60 p-4 sm:flex-row sm:items-end sm:gap-4"
            >
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">{group.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatGroupCategories(group.categories)}
                </p>
              </div>
              <Field className="w-full sm:w-40">
                <FieldLabel htmlFor={`group-budget-${index}`}>
                  Limit ({defaultCurrency})
                </FieldLabel>
                <Input
                  id={`group-budget-${index}`}
                  type="number"
                  min={0}
                  step="0.01"
                  value={group.budget}
                  onChange={(event) =>
                    handleGroupBudgetChange(index, event.target.value)
                  }
                />
              </Field>
            </div>
          ))}
        </CardContent>
      </Card>

      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <WalletIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        Changes save automatically and sync to your cloud account when signed in.
      </p>
    </div>
  )
}
