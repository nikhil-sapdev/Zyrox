import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

export type AccountType =
  | "checking"
  | "savings"
  | "credit"
  | "investment"
  | "cash"

export type TransactionType = "income" | "expense"

export const CATEGORIES = [
  "Food",
  "Home",
  "Transport",
  "Shopping",
  "Entertainment",
  "Health",
  "Debt",
  "Savings",
  "Salary",
  "Freelance",
  "Other",
] as const

export type Category = (typeof CATEGORIES)[number]

export const ACCOUNT_TYPES = [
  "checking",
  "savings",
  "credit",
  "investment",
  "cash",
] as const

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  checking: "Checking",
  savings: "Savings",
  credit: "Credit card",
  investment: "Investment",
  cash: "Cash",
}

export const ACCOUNT_TYPE_ITEMS = ACCOUNT_TYPES.map((value) => ({
  value,
  label: ACCOUNT_TYPE_LABELS[value],
}))

export const CATEGORY_ITEMS = CATEGORIES.map((value) => ({
  value,
  label: value,
}))

export type RecurringKind = "regular" | "debt" | "savings"

export type RecurringFrequency = "weekly" | "monthly" | "yearly"

export const RECURRING_KINDS = ["regular", "debt", "savings"] as const

export const RECURRING_KIND_LABELS: Record<RecurringKind, string> = {
  regular: "Regular",
  debt: "Debt",
  savings: "Savings",
}

export const RECURRING_KIND_ITEMS = [
  { value: "regular", label: "Regular expense" },
  { value: "debt", label: "Debt repayment" },
  { value: "savings", label: "Savings" },
]

export const RECURRING_FREQUENCIES = [
  "weekly",
  "monthly",
  "yearly",
] as const

export const FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
}

export const FREQUENCY_ITEMS = RECURRING_FREQUENCIES.map((value) => ({
  value,
  label: FREQUENCY_LABELS[value],
}))

export type CurrencyCode = "USD" | "EUR" | "GBP" | "INR"

export const CURRENCIES: Record<
  CurrencyCode,
  { label: string; locale: string; rate: number }
> = {
  USD: { label: "US Dollar", locale: "en-US", rate: 1 },
  EUR: { label: "Euro", locale: "en-IE", rate: 0.92 },
  GBP: { label: "British Pound", locale: "en-GB", rate: 0.79 },
  INR: { label: "Indian Rupee", locale: "en-IN", rate: 83.2 },
}

export const CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[]

export const CURRENCY_ITEMS = CURRENCY_CODES.map((value) => ({
  value,
  label: `${value} · ${CURRENCIES[value].label}`,
}))

export interface Account {
  id: string
  name: string
  institution: string
  type: AccountType
  balance: number
  last4: string
}

export interface Transaction {
  id: string
  accountId: string
  name: string
  category: Category
  type: TransactionType
  amount: number
  date: string
}

export interface RecurringPayment {
  id: string
  name: string
  amount: number
  accountId: string
  category: Category
  kind: RecurringKind
  targetAccountId?: string
  frequency: RecurringFrequency
  nextDate: string
  lastPaidDate?: string
}

export interface NewRecurringPayment {
  name: string
  amount: number
  accountId: string
  category: Category
  kind: RecurringKind
  targetAccountId?: string
  frequency: RecurringFrequency
  nextDate: string
}

export interface UpcomingOccurrence {
  payment: RecurringPayment
  dateKey: string
  overdue: boolean
}

export interface Profile {
  name: string
  email: string
}

export interface Preferences {
  hideBalances: boolean
  weeklySummary: boolean
  currency: CurrencyCode
}

export interface FinanceState {
  accounts: Account[]
  transactions: Transaction[]
  recurringPayments: RecurringPayment[]
  profile: Profile
  preferences: Preferences
}

export interface NewTransaction {
  name: string
  category: Category
  type: TransactionType
  amount: number
  accountId: string
}

export interface AccountInput {
  name: string
  institution: string
  type: AccountType
  balance: number
}

export const MONTHLY_BUDGET = 2500

export const BUDGET_GROUPS: {
  name: string
  categories: Category[]
  budget: number
  color: string
}[] = [
  {
    name: "Home & bills",
    categories: ["Home"],
    budget: 1600,
    color: "var(--chart-1)",
  },
  {
    name: "Food & dining",
    categories: ["Food"],
    budget: 500,
    color: "var(--chart-2)",
  },
  {
    name: "Shopping & fun",
    categories: ["Shopping", "Entertainment"],
    budget: 300,
    color: "var(--chart-3)",
  },
  {
    name: "Everything else",
    categories: ["Transport", "Health", "Debt", "Savings", "Other"],
    budget: 100,
    color: "var(--chart-4)",
  },
]

const STORAGE_KEY = "zyrox:data:v1"
const LEGACY_STORAGE_KEY = "pennant:data:v1"

export function toDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function daysAgo(days: number): string {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() - days)
  return toDateKey(date)
}

function daysFromNow(days: number): string {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + days)
  return toDateKey(date)
}

function parseDateKey(key: string): Date {
  return new Date(`${key}T12:00:00`)
}

function addMonthsToKey(key: string, months: number): string {
  const [year, month, day] = key.split("-").map(Number)
  const target = new Date(year, month - 1 + months, 1, 12)
  const lastDay = new Date(
    target.getFullYear(),
    target.getMonth() + 1,
    0
  ).getDate()
  target.setDate(Math.min(day, lastDay))
  return toDateKey(target)
}

export function advanceDateKey(
  key: string,
  frequency: RecurringFrequency
): string {
  if (frequency === "weekly") {
    const date = parseDateKey(key)
    date.setDate(date.getDate() + 7)
    return toDateKey(date)
  }
  if (frequency === "monthly") {
    return addMonthsToKey(key, 1)
  }
  return addMonthsToKey(key, 12)
}

export function monthlyEquivalent(payment: RecurringPayment): number {
  if (payment.frequency === "weekly") {
    return (payment.amount * 52) / 12
  }
  if (payment.frequency === "yearly") {
    return payment.amount / 12
  }
  return payment.amount
}

export function getUpcomingOccurrences(
  payments: RecurringPayment[],
  monthPrefix: string,
  todayKey: string
): UpcomingOccurrence[] {
  const [year, month] = monthPrefix.split("-").map(Number)
  const monthStart = `${monthPrefix}-01`
  const lastDay = new Date(year, month, 0).getDate()
  const monthEnd = `${monthPrefix}-${String(lastDay).padStart(2, "0")}`
  const occurrences: UpcomingOccurrence[] = []

  for (const payment of payments) {
    let key = payment.nextDate
    let steps = 0

    while (key < monthStart && steps < 800) {
      key = advanceDateKey(key, payment.frequency)
      steps += 1
    }

    while (key <= monthEnd && key.startsWith(monthPrefix) && steps < 800) {
      occurrences.push({ payment, dateKey: key, overdue: key < todayKey })
      key = advanceDateKey(key, payment.frequency)
      steps += 1
    }
  }

  return occurrences.sort((a, b) => a.dateKey.localeCompare(b.dateKey))
}

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function randomLast4(): string {
  return String(Math.floor(1000 + Math.random() * 9000))
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
}

export function createInitialState(): FinanceState {
  return {
    accounts: [
      {
        id: "acc-checking",
        name: "Everyday Checking",
        institution: "Northbank",
        type: "checking",
        balance: 4280.65,
        last4: "4821",
      },
      {
        id: "acc-savings",
        name: "Rainy Day Savings",
        institution: "Northbank",
        type: "savings",
        balance: 12450,
        last4: "7730",
      },
      {
        id: "acc-credit",
        name: "Travel Rewards",
        institution: "Vela Card",
        type: "credit",
        balance: -642.18,
        last4: "1048",
      },
      {
        id: "acc-invest",
        name: "Index Fund",
        institution: "Pennant Invest",
        type: "investment",
        balance: 8771.95,
        last4: "2216",
      },
    ],
    transactions: [
      {
        id: "txn-01",
        accountId: "acc-credit",
        name: "Blue Bottle Coffee",
        category: "Food",
        type: "expense",
        amount: 6.5,
        date: daysAgo(0),
      },
      {
        id: "txn-02",
        accountId: "acc-credit",
        name: "Corner Bakery",
        category: "Food",
        type: "expense",
        amount: 14.2,
        date: daysAgo(0),
      },
      {
        id: "txn-03",
        accountId: "acc-credit",
        name: "Whole Foods Market",
        category: "Food",
        type: "expense",
        amount: 86.42,
        date: daysAgo(1),
      },
      {
        id: "txn-04",
        accountId: "acc-credit",
        name: "Uber",
        category: "Transport",
        type: "expense",
        amount: 18.6,
        date: daysAgo(1),
      },
      {
        id: "txn-05",
        accountId: "acc-credit",
        name: "Spotify",
        category: "Entertainment",
        type: "expense",
        amount: 11.99,
        date: daysAgo(2),
      },
      {
        id: "txn-06",
        accountId: "acc-credit",
        name: "Vue Cinema",
        category: "Entertainment",
        type: "expense",
        amount: 28,
        date: daysAgo(2),
      },
      {
        id: "txn-07",
        accountId: "acc-checking",
        name: "Metro card",
        category: "Transport",
        type: "expense",
        amount: 32,
        date: daysAgo(3),
      },
      {
        id: "txn-08",
        accountId: "acc-credit",
        name: "The Bookshop",
        category: "Shopping",
        type: "expense",
        amount: 22.5,
        date: daysAgo(3),
      },
      {
        id: "txn-09",
        accountId: "acc-checking",
        name: "Freelance project",
        category: "Freelance",
        type: "income",
        amount: 650,
        date: daysAgo(4),
      },
      {
        id: "txn-10",
        accountId: "acc-credit",
        name: "Target",
        category: "Shopping",
        type: "expense",
        amount: 64.3,
        date: daysAgo(4),
      },
      {
        id: "txn-11",
        accountId: "acc-checking",
        name: "Pharmacy",
        category: "Health",
        type: "expense",
        amount: 24.15,
        date: daysAgo(5),
      },
      {
        id: "txn-12",
        accountId: "acc-checking",
        name: "Farmers market",
        category: "Food",
        type: "expense",
        amount: 41.75,
        date: daysAgo(5),
      },
      {
        id: "txn-13",
        accountId: "acc-checking",
        name: "Monthly salary",
        category: "Salary",
        type: "income",
        amount: 4200,
        date: daysAgo(6),
      },
      {
        id: "txn-14",
        accountId: "acc-checking",
        name: "Rent payment",
        category: "Home",
        type: "expense",
        amount: 1450,
        date: daysAgo(8),
      },
      {
        id: "txn-15",
        accountId: "acc-checking",
        name: "Internet bill",
        category: "Home",
        type: "expense",
        amount: 55,
        date: daysAgo(9),
      },
      {
        id: "txn-16",
        accountId: "acc-credit",
        name: "Dinner with friends",
        category: "Food",
        type: "expense",
        amount: 72.4,
        date: daysAgo(11),
      },
    ],
    recurringPayments: [
      {
        id: "rec-rent",
        name: "Rent",
        amount: 1450,
        accountId: "acc-checking",
        category: "Home",
        kind: "regular",
        frequency: "monthly",
        nextDate: daysFromNow(2),
      },
      {
        id: "rec-spotify",
        name: "Spotify",
        amount: 11.99,
        accountId: "acc-credit",
        category: "Entertainment",
        kind: "regular",
        frequency: "monthly",
        nextDate: daysFromNow(4),
      },
      {
        id: "rec-credit-card",
        name: "Credit card payment",
        amount: 300,
        accountId: "acc-checking",
        category: "Debt",
        kind: "debt",
        targetAccountId: "acc-credit",
        frequency: "monthly",
        nextDate: daysFromNow(5),
      },
      {
        id: "rec-emergency-fund",
        name: "Emergency fund",
        amount: 400,
        accountId: "acc-checking",
        category: "Savings",
        kind: "savings",
        targetAccountId: "acc-savings",
        frequency: "monthly",
        nextDate: daysFromNow(8),
      },
    ],
    profile: {
      name: "Alex Morgan",
      email: "alex@example.com",
    },
    preferences: {
      hideBalances: false,
      weeklySummary: true,
      currency: "USD",
    },
  }
}

function loadState(): FinanceState {
  const fallback = createInitialState()

  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!raw) {
      return fallback
    }

    const parsed = JSON.parse(raw) as Partial<FinanceState>
    if (
      !Array.isArray(parsed.accounts) ||
      !Array.isArray(parsed.transactions) ||
      !parsed.profile ||
      !parsed.preferences
    ) {
      return fallback
    }

    return {
      accounts: parsed.accounts,
      transactions: parsed.transactions,
      recurringPayments: Array.isArray(parsed.recurringPayments)
        ? parsed.recurringPayments
        : fallback.recurringPayments,
      profile: { ...fallback.profile, ...parsed.profile },
      preferences: { ...fallback.preferences, ...parsed.preferences },
    }
  } catch {
    return fallback
  }
}

interface FinanceContextValue extends FinanceState {
  addTransaction: (input: NewTransaction) => void
  addRecurringPayment: (input: NewRecurringPayment) => void
  deleteRecurringPayment: (id: string) => void
  recordRecurringPayment: (id: string) => void
  addAccount: (input: AccountInput) => void
  updateAccount: (id: string, input: AccountInput) => void
  deleteAccount: (id: string) => void
  updateProfile: (profile: Profile) => void
  updatePreferences: (patch: Partial<Preferences>) => void
  resetData: () => void
}

const FinanceContext = createContext<FinanceContextValue | undefined>(
  undefined
)

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<FinanceState>(loadState)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage can be full or blocked. The app still works for this session.
    }
  }, [state])

  const addTransaction = useCallback((input: NewTransaction) => {
    const amount = roundMoney(Math.abs(input.amount))

    setState((current) => {
      if (!current.accounts.some((account) => account.id === input.accountId)) {
        return current
      }

      const change = input.type === "income" ? amount : -amount
      const transaction: Transaction = {
        id: makeId("txn"),
        accountId: input.accountId,
        name: input.name.trim(),
        category: input.category,
        type: input.type,
        amount,
        date: toDateKey(new Date()),
      }

      return {
        ...current,
        accounts: current.accounts.map((account) =>
          account.id === input.accountId
            ? { ...account, balance: roundMoney(account.balance + change) }
            : account
        ),
        transactions: [transaction, ...current.transactions],
      }
    })
  }, [])

  const addRecurringPayment = useCallback((input: NewRecurringPayment) => {
    const amount = roundMoney(Math.abs(input.amount))

    setState((current) => {
      if (!current.accounts.some((account) => account.id === input.accountId)) {
        return current
      }

      const payment: RecurringPayment = {
        id: makeId("rec"),
        name: input.name.trim(),
        amount,
        accountId: input.accountId,
        category:
          input.kind === "debt"
            ? "Debt"
            : input.kind === "savings"
              ? "Savings"
              : input.category,
        kind: input.kind,
        targetAccountId:
          input.kind === "regular" ? undefined : input.targetAccountId,
        frequency: input.frequency,
        nextDate: input.nextDate,
      }

      return {
        ...current,
        recurringPayments: [...current.recurringPayments, payment],
      }
    })
  }, [])

  const deleteRecurringPayment = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      recurringPayments: current.recurringPayments.filter(
        (payment) => payment.id !== id
      ),
    }))
  }, [])

  const recordRecurringPayment = useCallback((id: string) => {
    setState((current) => {
      const payment = current.recurringPayments.find((item) => item.id === id)
      if (!payment) {
        return current
      }
      if (!current.accounts.some((account) => account.id === payment.accountId)) {
        return current
      }

      const amount = roundMoney(Math.abs(payment.amount))
      const todayKey = toDateKey(new Date())
      const targetId =
        payment.kind === "regular" ? undefined : payment.targetAccountId
      const movesToTarget =
        targetId !== undefined &&
        targetId !== payment.accountId &&
        current.accounts.some((account) => account.id === targetId)

      const transaction: Transaction = {
        id: makeId("txn"),
        accountId: payment.accountId,
        name: payment.name,
        category: payment.category,
        type: "expense",
        amount,
        date: todayKey,
      }

      return {
        ...current,
        accounts: current.accounts.map((account) => {
          if (account.id === payment.accountId) {
            return {
              ...account,
              balance: roundMoney(account.balance - amount),
            }
          }
          if (movesToTarget && account.id === targetId) {
            return {
              ...account,
              balance: roundMoney(account.balance + amount),
            }
          }
          return account
        }),
        transactions: [transaction, ...current.transactions],
        recurringPayments: current.recurringPayments.map((item) =>
          item.id === id
            ? {
                ...item,
                lastPaidDate: todayKey,
                nextDate: advanceDateKey(item.nextDate, item.frequency),
              }
            : item
        ),
      }
    })
  }, [])

  const addAccount = useCallback((input: AccountInput) => {
    const account: Account = {
      id: makeId("acc"),
      name: input.name.trim(),
      institution: input.institution.trim() || "Personal",
      type: input.type,
      balance: roundMoney(input.balance),
      last4: randomLast4(),
    }

    setState((current) => ({
      ...current,
      accounts: [...current.accounts, account],
    }))
  }, [])

  const updateAccount = useCallback((id: string, input: AccountInput) => {
    setState((current) => ({
      ...current,
      accounts: current.accounts.map((account) =>
        account.id === id
          ? {
              ...account,
              name: input.name.trim(),
              institution: input.institution.trim() || "Personal",
              type: input.type,
              balance: roundMoney(input.balance),
            }
          : account
      ),
    }))
  }, [])

  const deleteAccount = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      accounts: current.accounts.filter((account) => account.id !== id),
      transactions: current.transactions.filter(
        (transaction) => transaction.accountId !== id
      ),
      recurringPayments: current.recurringPayments.filter(
        (payment) =>
          payment.accountId !== id && payment.targetAccountId !== id
      ),
    }))
  }, [])

  const updateProfile = useCallback((profile: Profile) => {
    setState((current) => ({
      ...current,
      profile: { name: profile.name.trim(), email: profile.email.trim() },
    }))
  }, [])

  const updatePreferences = useCallback((patch: Partial<Preferences>) => {
    setState((current) => ({
      ...current,
      preferences: { ...current.preferences, ...patch },
    }))
  }, [])

  const resetData = useCallback(() => {
    setState(createInitialState())
  }, [])

  const value = useMemo<FinanceContextValue>(
    () => ({
      ...state,
      addTransaction,
      addRecurringPayment,
      deleteRecurringPayment,
      recordRecurringPayment,
      addAccount,
      updateAccount,
      deleteAccount,
      updateProfile,
      updatePreferences,
      resetData,
    }),
    [
      state,
      addTransaction,
      addRecurringPayment,
      deleteRecurringPayment,
      recordRecurringPayment,
      addAccount,
      updateAccount,
      deleteAccount,
      updateProfile,
      updatePreferences,
      resetData,
    ]
  )

  return (
    <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
  )
}

export function useFinance(): FinanceContextValue {
  const context = useContext(FinanceContext)

  if (!context) {
    throw new Error("useFinance must be used within a FinanceProvider")
  }

  return context
}

export function formatAmount(
  amount: number,
  currency: CurrencyCode,
  options: { hide?: boolean; decimals?: number } = {}
): string {
  if (options.hide) {
    return "••••••"
  }

  const { locale, rate } = CURRENCIES[currency]
  const decimals = options.decimals ?? 2

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount * rate)
}

export function formatSigned(
  amount: number,
  currency: CurrencyCode,
  options: { hide?: boolean; decimals?: number } = {}
): string {
  const absolute = formatAmount(Math.abs(amount), currency, options)
  if (options.hide) {
    return absolute
  }
  if (amount > 0) {
    return `+${absolute}`
  }
  if (amount < 0) {
    return `−${absolute}`
  }
  return absolute
}

export function formatDateLabel(dateKey: string): string {
  const today = toDateKey(new Date())
  const yesterdayDate = new Date()
  yesterdayDate.setDate(yesterdayDate.getDate() - 1)
  const yesterday = toDateKey(yesterdayDate)

  if (dateKey === today) {
    return "Today"
  }
  if (dateKey === yesterday) {
    return "Yesterday"
  }

  const date = new Date(`${dateKey}T12:00:00`)
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date)
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return "P"
  }
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}
