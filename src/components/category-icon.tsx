import {
  BanknoteIcon,
  BriefcaseBusinessIcon,
  CircleEllipsisIcon,
  ClapperboardIcon,
  CreditCardIcon,
  HeartPulseIcon,
  HouseIcon,
  LandmarkIcon,
  LaptopIcon,
  PiggyBankIcon,
  ShoppingBagIcon,
  TagsIcon,
  TrainFrontIcon,
  TrendingUpIcon,
  UtensilsIcon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import type {
  AccountType,
  Category,
  TransactionType,
} from "@/lib/finance"

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Food: UtensilsIcon,
  Home: HouseIcon,
  Transport: TrainFrontIcon,
  Shopping: ShoppingBagIcon,
  Entertainment: ClapperboardIcon,
  Health: HeartPulseIcon,
  Debt: CreditCardIcon,
  Savings: PiggyBankIcon,
  Salary: BriefcaseBusinessIcon,
  Freelance: LaptopIcon,
  Other: CircleEllipsisIcon,
}

const ACCOUNT_ICONS: Record<AccountType, LucideIcon> = {
  checking: LandmarkIcon,
  savings: PiggyBankIcon,
  credit: CreditCardIcon,
  investment: TrendingUpIcon,
  cash: BanknoteIcon,
}

export function CategoryIcon({
  category,
  type,
  className,
}: {
  category: Category
  type: TransactionType
  className?: string
}) {
  const Icon = CATEGORY_ICONS[category] ?? TagsIcon

  return (
    <div
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-xl",
        type === "income"
          ? "bg-primary text-primary-foreground"
          : "bg-muted text-foreground",
        className
      )}
      aria-hidden="true"
    >
      <Icon className="size-5" />
    </div>
  )
}

export function AccountTypeIcon({
  type,
  className,
}: {
  type: AccountType
  className?: string
}) {
  const Icon = ACCOUNT_ICONS[type] ?? LandmarkIcon

  return (
    <div
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-2xl bg-muted text-foreground",
        className
      )}
      aria-hidden="true"
    >
      <Icon className="size-5" />
    </div>
  )
}
