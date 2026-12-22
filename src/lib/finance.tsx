import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

import type { CloudUser } from "./firebase"
import { isFirebaseConfigured } from "./firebase-config"

export type CloudStatus = "signed-out" | "syncing" | "synced" | "error"

export type AccountType = string

export interface AccountTypeDef {
  id: string
  name: string
}

export type TransactionType = "income" | "expense" | "transfer"

export type SubCategory = "Need" | "Want" | "Saving"

export const SUB_CATEGORIES = ["Need", "Want", "Saving"] as const

export const SUB_CATEGORY_ITEMS = SUB_CATEGORIES.map((value) => ({
  value,
  label: value,
}))

export type ThemePreference = "light" | "dark" | "system"

const THEME_PREFERENCE_KEY = "zyrox-theme"

function readLocalTheme(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_PREFERENCE_KEY)
    if (stored === "light" || stored === "dark" || stored === "system") {
      return stored
    }
  } catch {
    // Storage can be blocked. Use the default theme.
  }
  return "light"
}

export const DEFAULT_CATEGORIES = [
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

export type Category = string

export interface BudgetGroup {
  name: string
  categories: Category[]
  budget: number
  color: string
}

export const DEFAULT_ACCOUNT_TYPES: AccountTypeDef[] = [
  { id: "checking", name: "Checking" },
  { id: "savings", name: "Savings" },
  { id: "credit", name: "Credit card" },
  { id: "investment", name: "Investment" },
  { id: "cash", name: "Cash" },
]

export type RecurringKind = "regular" | "debt" | "savings" | "income"

export type RecurringFrequency = "weekly" | "monthly" | "yearly"

export const RECURRING_KINDS = [
  "regular",
  "debt",
  "savings",
  "income",
] as const

export const RECURRING_KIND_LABELS: Record<RecurringKind, string> = {
  regular: "Regular",
  debt: "Debt",
  savings: "Savings",
  income: "Income",
}

export const RECURRING_KIND_ITEMS = [
  { value: "regular", label: "Regular expense" },
  { value: "debt", label: "Debt repayment" },
  { value: "savings", label: "Savings" },
  { value: "income", label: "Income" },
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
  type: AccountType
  balance: number
  last4: string
}

export function accountLabel(account: Account): string {
  return account.last4
    ? `${account.name} · •••• ${account.last4}`
    : account.name
}

export interface Transaction {
  id: string
  accountId: string
  toAccountId?: string
  name: string
  category: Category
  type: TransactionType
  amount: number
  date: string
  subCategory?: SubCategory
  recurringId?: string
}

export interface RecurringPayment {
  id: string
  name: string
  amount: number
  accountId: string
  category: Category
  kind: RecurringKind
  subCategory?: SubCategory
  targetAccountId?: string
  frequency: RecurringFrequency
  nextDate: string
  endDate?: string
  lastPaidDate?: string
}

export interface NewRecurringPayment {
  name: string
  amount: number
  accountId: string
  category: Category
  kind: RecurringKind
  subCategory?: SubCategory
  targetAccountId?: string
  frequency: RecurringFrequency
  nextDate: string
  endDate?: string
}

export interface UpcomingOccurrence {
  payment: RecurringPayment
  dateKey: string
  overdue: boolean
}

export interface Profile {
  name: string
  email: string
  photo?: string
}

export interface Preferences {
  hideBalances: boolean
  weeklySummary: boolean
  currency: CurrencyCode
  defaultCurrency: CurrencyCode
  theme: ThemePreference
}

export interface FinanceState {
  accounts: Account[]
  transactions: Transaction[]
  recurringPayments: RecurringPayment[]
  categories: Category[]
  profile: Profile
  preferences: Preferences
  accountTypes: AccountTypeDef[]
  monthlyBudget: number
  budgetGroups: BudgetGroup[]
}

export interface NewTransaction {
  name: string
  category: Category
  type: TransactionType
  amount: number
  accountId: string
  toAccountId?: string
  subCategory?: SubCategory
}

export interface NewTransactionInput extends NewTransaction {
  date?: string
}

export interface AccountInput {
  name: string
  type: AccountType
  balance: number
  last4: string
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
const SYNC_MARKER_PREFIX = "zyrox:synced:"

function readSyncMarker(uid: string): string {
  try {
    return localStorage.getItem(SYNC_MARKER_PREFIX + uid) ?? ""
  } catch {
    return ""
  }
}

function writeSyncMarker(uid: string, payload: string) {
  try {
    localStorage.setItem(SYNC_MARKER_PREFIX + uid, payload)
  } catch {
    // Storage can be full or blocked. Sync still works for this session.
  }
}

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

export function lastDateFromRemaining(
  nextDate: string,
  frequency: RecurringFrequency,
  remaining: number
): string {
  let key = nextDate
  for (let step = 1; step < remaining; step += 1) {
    key = advanceDateKey(key, frequency)
  }
  return key
}

export function remainingOccurrences(payment: RecurringPayment): number | null {
  if (!payment.endDate) {
    return null
  }
  let count = 0
  let key = payment.nextDate
  while (key <= payment.endDate && count < 10000) {
    count += 1
    key = advanceDateKey(key, payment.frequency)
  }
  return count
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
    if (payment.endDate && payment.nextDate > payment.endDate) {
      continue
    }
    let key = payment.nextDate
    let steps = 0

    while (key < monthStart && steps < 800) {
      key = advanceDateKey(key, payment.frequency)
      steps += 1
    }

    if (payment.endDate && key > payment.endDate) {
      continue
    }

    while (key <= monthEnd && key.startsWith(monthPrefix) && steps < 800) {
      if (payment.endDate && key > payment.endDate) {
        break
      }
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

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
}

function transactionDeltas(
  transaction: Pick<Transaction, "type" | "accountId" | "toAccountId" | "amount">
): Map<string, number> {
  const deltas = new Map<string, number>()
  const add = (accountId: string, change: number) => {
    if (!accountId) {
      return
    }
    deltas.set(accountId, (deltas.get(accountId) ?? 0) + change)
  }
  const amount = Math.abs(transaction.amount)
  if (transaction.type === "income") {
    add(transaction.accountId, amount)
  } else if (transaction.type === "transfer") {
    add(transaction.accountId, -amount)
    add(transaction.toAccountId ?? "", amount)
  } else {
    add(transaction.accountId, -amount)
  }
  return deltas
}

function applyAccountDeltas(
  accounts: Account[],
  deltas: Map<string, number>
): Account[] {
  return accounts.map((account) => {
    const change = deltas.get(account.id)
    if (!change) {
      return account
    }
    return { ...account, balance: roundMoney(account.balance + change) }
  })
}

export function createInitialState(): FinanceState {
  return {
    accounts: [
      {
        id: "acc-checking",
        name: "Everyday Checking",
        type: "checking",
        balance: 4280.65,
        last4: "4821",
      },
      {
        id: "acc-savings",
        name: "Rainy Day Savings",
        type: "savings",
        balance: 12450,
        last4: "7730",
      },
      {
        id: "acc-credit",
        name: "Travel Rewards",
        type: "credit",
        balance: -642.18,
        last4: "1048",
      },
      {
        id: "acc-invest",
        name: "Index Fund",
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
    categories: [...DEFAULT_CATEGORIES],
    profile: {
      name: "Alex Morgan",
      email: "alex@example.com",
      photo: "",
    },
    preferences: {
      hideBalances: false,
      weeklySummary: true,
      currency: "USD",
      defaultCurrency: "USD",
      theme: "light",
    },
    accountTypes: DEFAULT_ACCOUNT_TYPES.map((type) => ({ ...type })),
    monthlyBudget: MONTHLY_BUDGET,
    budgetGroups: BUDGET_GROUPS.map((group) => ({
      ...group,
      categories: [...group.categories],
    })),
  }
}

export function createEmptyState(): FinanceState {
  return {
    accounts: [],
    transactions: [],
    recurringPayments: [],
    categories: [...DEFAULT_CATEGORIES],
    profile: { name: "", email: "", photo: "" },
    preferences: {
      hideBalances: false,
      weeklySummary: true,
      currency: "USD",
      defaultCurrency: "USD",
      theme: readLocalTheme(),
    },
    accountTypes: DEFAULT_ACCOUNT_TYPES.map((type) => ({ ...type })),
    monthlyBudget: MONTHLY_BUDGET,
    budgetGroups: BUDGET_GROUPS.map((group) => ({
      ...group,
      categories: [...group.categories],
    })),
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function parseAccount(
  raw: unknown,
  accountTypes: AccountTypeDef[]
): Account | null {
  if (!isRecord(raw)) {
    return null
  }
  const balance = Number(raw.balance)
  if (typeof raw.id !== "string" || !raw.id) {
    return null
  }
  if (typeof raw.name !== "string" || !raw.name.trim()) {
    return null
  }
  if (!accountTypes.some((type) => type.id === raw.type)) {
    return null
  }
  if (!Number.isFinite(balance)) {
    return null
  }

  // Old accounts had a bank name and a random number. Clear that number so
  // the user can enter the real last 4 digits.
  const isLegacy = typeof raw.institution === "string"
  const rawLast4 = typeof raw.last4 === "string" ? raw.last4.trim() : ""
  const last4 = !isLegacy && /^\d{4}$/.test(rawLast4) ? rawLast4 : ""

  return {
    id: raw.id,
    name: raw.name.trim(),
    type: raw.type as AccountType,
    balance: roundMoney(balance),
    last4,
  }
}

function parseTransaction(raw: unknown): Transaction | null {
  if (!isRecord(raw)) {
    return null
  }
  const amount = Number(raw.amount)
  if (typeof raw.id !== "string" || !raw.id) {
    return null
  }
  if (
    raw.type !== "income" &&
    raw.type !== "expense" &&
    raw.type !== "transfer"
  ) {
    return null
  }
  if (typeof raw.accountId !== "string") {
    return null
  }
  // Income can have no account.
  if (!raw.accountId && raw.type !== "income") {
    return null
  }
  if (typeof raw.name !== "string" || !raw.name.trim()) {
    return null
  }
  if (typeof raw.category !== "string" || !raw.category.trim()) {
    return null
  }
  if (!Number.isFinite(amount) || amount < 0) {
    return null
  }
  if (typeof raw.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw.date)) {
    return null
  }
  let toAccountId: string | undefined
  if (raw.type === "transfer") {
    if (typeof raw.toAccountId !== "string" || !raw.toAccountId) {
      return null
    }
    toAccountId = raw.toAccountId
  }

  return {
    id: raw.id,
    accountId: raw.accountId,
    toAccountId,
    name: raw.name.trim(),
    category: raw.category.trim(),
    type: raw.type,
    amount: roundMoney(amount),
    date: raw.date,
    subCategory: SUB_CATEGORIES.includes(raw.subCategory as SubCategory)
      ? (raw.subCategory as SubCategory)
      : undefined,
    recurringId:
      typeof raw.recurringId === "string" && raw.recurringId
        ? raw.recurringId
        : undefined,
  }
}

function parseRecurringPayment(raw: unknown): RecurringPayment | null {
  if (!isRecord(raw)) {
    return null
  }
  const amount = Number(raw.amount)
  if (typeof raw.id !== "string" || !raw.id) {
    return null
  }
  if (!RECURRING_KINDS.includes(raw.kind as RecurringKind)) {
    return null
  }
  if (typeof raw.accountId !== "string") {
    return null
  }
  // Income can have no account.
  if (!raw.accountId && raw.kind !== "income") {
    return null
  }
  if (typeof raw.name !== "string" || !raw.name.trim()) {
    return null
  }
  if (typeof raw.category !== "string" || !raw.category.trim()) {
    return null
  }
  if (
    !RECURRING_FREQUENCIES.includes(raw.frequency as RecurringFrequency)
  ) {
    return null
  }
  if (!Number.isFinite(amount) || amount < 0) {
    return null
  }
  if (
    typeof raw.nextDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(raw.nextDate)
  ) {
    return null
  }

  return {
    id: raw.id,
    name: raw.name.trim(),
    amount: roundMoney(amount),
    accountId: raw.accountId,
    category: raw.category.trim(),
    kind: raw.kind as RecurringKind,
    subCategory: SUB_CATEGORIES.includes(raw.subCategory as SubCategory)
      ? (raw.subCategory as SubCategory)
      : undefined,
    targetAccountId:
      typeof raw.targetAccountId === "string" && raw.targetAccountId
        ? raw.targetAccountId
        : undefined,
    frequency: raw.frequency as RecurringFrequency,
    nextDate: raw.nextDate,
    endDate:
      typeof raw.endDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(raw.endDate) &&
      raw.endDate >= raw.nextDate
        ? raw.endDate
        : undefined,
    lastPaidDate:
      typeof raw.lastPaidDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(raw.lastPaidDate)
        ? raw.lastPaidDate
        : undefined,
  }
}

function parseState(raw: unknown): FinanceState | null {
  if (!isRecord(raw)) {
    return null
  }
  const source = isRecord(raw.data) ? raw.data : raw
  if (!Array.isArray(source.accounts) || !Array.isArray(source.transactions)) {
    return null
  }

  const accountTypes: AccountTypeDef[] = []
  const seenTypeIds = new Set<string>()
  if (Array.isArray(source.accountTypes)) {
    for (const item of source.accountTypes) {
      if (!isRecord(item)) {
        continue
      }
      const id = typeof item.id === "string" ? item.id.trim() : ""
      const name = typeof item.name === "string" ? item.name.trim() : ""
      if (!id || !name || seenTypeIds.has(id)) {
        continue
      }
      seenTypeIds.add(id)
      accountTypes.push({ id, name })
    }
  }
  if (accountTypes.length === 0) {
    DEFAULT_ACCOUNT_TYPES.forEach((type) =>
      accountTypes.push({ ...type })
    )
  }

  const accounts = source.accounts.map((raw) =>
    parseAccount(raw, accountTypes)
  )
  if (accounts.some((account) => account === null)) {
    return null
  }
  const validAccounts = accounts as Account[]
  const accountIds = new Set(validAccounts.map((account) => account.id))

  const transactions = source.transactions.map(parseTransaction)
  if (transactions.some((transaction) => transaction === null)) {
    return null
  }
  const validTransactions = (transactions as Transaction[]).filter(
    (transaction) =>
      (transaction.type === "income" && transaction.accountId === "") ||
      (accountIds.has(transaction.accountId) &&
        (transaction.type !== "transfer" ||
          (transaction.toAccountId !== undefined &&
            accountIds.has(transaction.toAccountId))))
  )

  let recurringPayments: RecurringPayment[] = []
  if (Array.isArray(source.recurringPayments)) {
    const parsedPayments = source.recurringPayments.map(parseRecurringPayment)
    if (parsedPayments.some((payment) => payment === null)) {
      return null
    }
    recurringPayments = (parsedPayments as RecurringPayment[]).filter(
      (payment) =>
        accountIds.has(payment.accountId) ||
        (payment.kind === "income" && payment.accountId === "")
    )
  }

  const categories: Category[] = []
  const seenCategories = new Set<string>()
  const pushCategory = (raw: string) => {
    const name = raw.trim()
    if (!name || seenCategories.has(name.toLowerCase())) {
      return
    }
    seenCategories.add(name.toLowerCase())
    categories.push(name)
  }
  if (Array.isArray(source.categories)) {
    for (const item of source.categories) {
      if (typeof item === "string") {
        pushCategory(item)
      }
    }
  }
  if (categories.length === 0) {
    DEFAULT_CATEGORIES.forEach(pushCategory)
  }
  for (const transaction of validTransactions) {
    pushCategory(transaction.category)
  }
  for (const payment of recurringPayments) {
    pushCategory(payment.category)
  }

  const profile = isRecord(source.profile) ? source.profile : {}
  const preferences = isRecord(source.preferences) ? source.preferences : {}

  const monthlyBudget =
    typeof source.monthlyBudget === "number" &&
    Number.isFinite(source.monthlyBudget) &&
    source.monthlyBudget > 0
      ? source.monthlyBudget
      : MONTHLY_BUDGET

  const budgetGroups: BudgetGroup[] = []
  if (Array.isArray(source.budgetGroups)) {
    for (const item of source.budgetGroups) {
      if (!isRecord(item)) {
        continue
      }
      const name = typeof item.name === "string" ? item.name.trim() : ""
      if (!name) {
        continue
      }
      const categories = Array.isArray(item.categories)
        ? item.categories
            .filter((c): c is string => typeof c === "string")
            .map((c) => c.trim())
            .filter(Boolean)
        : []
      const budget =
        typeof item.budget === "number" && Number.isFinite(item.budget) && item.budget >= 0
          ? item.budget
          : 0
      const color =
        typeof item.color === "string" && item.color.trim()
          ? item.color.trim()
          : "var(--chart-1)"
      budgetGroups.push({ name, categories, budget, color })
    }
  }
  if (budgetGroups.length === 0) {
    BUDGET_GROUPS.forEach((group) =>
      budgetGroups.push({
        name: group.name,
        categories: [...group.categories],
        budget: group.budget,
        color: group.color,
      })
    )
  }

  return {
    accounts: validAccounts,
    transactions: validTransactions,
    recurringPayments,
    categories,
    profile: {
      name: typeof profile.name === "string" ? profile.name.trim() : "",
      email: typeof profile.email === "string" ? profile.email.trim() : "",
      photo: typeof profile.photo === "string" ? profile.photo : "",
    },
    preferences: {
      hideBalances:
        typeof preferences.hideBalances === "boolean"
          ? preferences.hideBalances
          : false,
      weeklySummary:
        typeof preferences.weeklySummary === "boolean"
          ? preferences.weeklySummary
          : true,
      currency: CURRENCY_CODES.includes(preferences.currency as CurrencyCode)
        ? (preferences.currency as CurrencyCode)
        : "USD",
      defaultCurrency: CURRENCY_CODES.includes(
        preferences.defaultCurrency as CurrencyCode
      )
        ? (preferences.defaultCurrency as CurrencyCode)
        : "USD",
      theme:
        preferences.theme === "light" ||
        preferences.theme === "dark" ||
        preferences.theme === "system"
          ? preferences.theme
          : readLocalTheme(),
    },
    accountTypes,
    monthlyBudget,
    budgetGroups,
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

    return parseState(JSON.parse(raw)) ?? fallback
  } catch {
    return fallback
  }
}

interface FinanceContextValue extends FinanceState {
  addTransaction: (input: NewTransactionInput) => void
  updateTransaction: (id: string, input: NewTransactionInput) => void
  deleteTransaction: (id: string) => void
  addRecurringPayment: (input: NewRecurringPayment) => void
  updateRecurringPayment: (id: string, input: NewRecurringPayment) => void
  deleteRecurringPayment: (id: string) => void
  recordRecurringPayment: (id: string) => void
  addAccount: (input: AccountInput) => void
  updateAccount: (id: string, input: AccountInput) => void
  deleteAccount: (id: string) => void
  addAccountType: (name: string) => void
  renameAccountType: (id: string, name: string) => void
  deleteAccountType: (id: string) => void
  updateProfile: (profile: Partial<Profile>) => void
  updatePreferences: (patch: Partial<Preferences>) => void
  addCategory: (name: string) => void
  renameCategory: (oldName: string, newName: string) => void
  deleteCategory: (name: string) => void
  updateMonthlyBudget: (value: number) => void
  updateBudgetGroups: (groups: BudgetGroup[]) => void
  resetData: () => void
  resetAllData: () => void
  importData: (raw: unknown) => boolean
  cloudUser: CloudUser | null
  cloudStatus: CloudStatus
  pendingCloudReplace: FinanceState | null
  resolveCloudReplace: (accept: boolean) => void
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name: string) => Promise<void>
  signOut: () => Promise<void>
}

const FinanceContext = createContext<FinanceContextValue | undefined>(
  undefined
)

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<FinanceState>(loadState)
  const [cloudUser, setCloudUser] = useState<CloudUser | null>(null)
  const [syncState, setSyncState] = useState<"syncing" | "synced" | "error">(
    "syncing"
  )
  const [syncedUid, setSyncedUid] = useState<string | null>(null)
  const [pendingCloudReplaceState, setPendingCloudReplaceState] = useState<
    FinanceState | null
  >(null)
  const pendingCloudReplace = cloudUser ? pendingCloudReplaceState : null
  const cloudStatus: CloudStatus = cloudUser ? syncState : "signed-out"
  const stateRef = useRef(state)
  const lastSyncedRef = useRef("")
  const signInActionRef = useRef(false)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage can be full or blocked. The app still works for this session.
    }
  }, [state])

  // Watch the Firebase sign in state. Firebase loads only when configured.
  useEffect(() => {
    if (!isFirebaseConfigured) {
      return undefined
    }
    let active = true
    let unsubscribe: (() => void) | undefined
    void import("./firebase").then((mod) => {
      if (!active) {
        return
      }
      unsubscribe = mod.watchAuth((user) => {
        if (active) {
          setCloudUser(user)
        }
      })
    })
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  // On sign in, load the cloud data. If the account already has data, ask
  // the user before it replaces the data in this browser. If the account
  // has no data yet, upload the data in this browser.
  useEffect(() => {
    if (!cloudUser) {
      lastSyncedRef.current = ""
      return undefined
    }

    let cancelled = false

    void (async () => {
      setSyncState("syncing")
      try {
        const mod = await import("./firebase")
        const cloud = await mod.loadCloudState(cloudUser.uid)
        if (cancelled) {
          return
        }
        const local = stateRef.current
        const localPayload = JSON.stringify(local)
        const parsed = cloud ? parseState(cloud) : null
        const cloudPayload = parsed ? JSON.stringify(parsed) : ""
        const askOnConflict = signInActionRef.current
        signInActionRef.current = false

        if (!parsed) {
          lastSyncedRef.current = localPayload
          await mod.saveCloudState(cloudUser.uid, local)
          if (cancelled) {
            return
          }
          writeSyncMarker(cloudUser.uid, localPayload)
          setSyncedUid(cloudUser.uid)
          setSyncState("synced")
        } else if (cloudPayload === localPayload) {
          // Local and cloud data are the same. No prompt is needed.
          lastSyncedRef.current = localPayload
          writeSyncMarker(cloudUser.uid, localPayload)
          setSyncedUid(cloudUser.uid)
          setSyncState("synced")
        } else if (askOnConflict) {
          // Ask before replacing local data after a sign in.
          setPendingCloudReplaceState(parsed)
        } else if (readSyncMarker(cloudUser.uid) === localPayload) {
          // This browser has no unsynced local changes. Take the cloud data.
          lastSyncedRef.current = cloudPayload
          writeSyncMarker(cloudUser.uid, cloudPayload)
          setState(parsed)
          setSyncedUid(cloudUser.uid)
          setSyncState("synced")
        } else {
          // Local changes are not in the cloud yet. Upload them.
          lastSyncedRef.current = localPayload
          await mod.saveCloudState(cloudUser.uid, local)
          if (cancelled) {
            return
          }
          writeSyncMarker(cloudUser.uid, localPayload)
          setSyncedUid(cloudUser.uid)
          setSyncState("synced")
        }
      } catch {
        if (!cancelled) {
          setSyncedUid(null)
          setSyncState("error")
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [cloudUser])

  // Save local changes to the cloud while signed in.
  useEffect(() => {
    if (!cloudUser || syncedUid !== cloudUser.uid) {
      return undefined
    }
    const timer = window.setTimeout(() => {
      const payload = JSON.stringify(stateRef.current)
      if (payload === lastSyncedRef.current) {
        return
      }
      lastSyncedRef.current = payload
      setSyncState("syncing")
      void import("./firebase")
        .then((mod) => mod.saveCloudState(cloudUser.uid, stateRef.current))
        .then(() => {
          writeSyncMarker(cloudUser.uid, payload)
          setSyncState("synced")
        })
        .catch(() => setSyncState("error"))
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [state, cloudUser, syncedUid])

  const addTransaction = useCallback((input: NewTransactionInput) => {
    const amount = roundMoney(Math.abs(input.amount))

    setState((current) => {
      if (input.type === "transfer") {
        if (
          input.accountId === input.toAccountId ||
          !current.accounts.some((account) => account.id === input.accountId) ||
          !current.accounts.some((account) => account.id === input.toAccountId)
        ) {
          return current
        }
      } else if (
        !current.accounts.some((account) => account.id === input.accountId)
      ) {
        return current
      }

      const date =
        input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date)
          ? input.date
          : toDateKey(new Date())
      const transaction: Transaction = {
        id: makeId("txn"),
        accountId: input.accountId,
        toAccountId: input.type === "transfer" ? input.toAccountId : undefined,
        name: input.name.trim(),
        category: input.category,
        type: input.type,
        amount,
        date,
        subCategory:
          input.type === "expense" ? input.subCategory : undefined,
      }

      return {
        ...current,
        accounts: applyAccountDeltas(
          current.accounts,
          transactionDeltas(transaction)
        ),
        transactions: [transaction, ...current.transactions],
      }
    })
  }, [])

  const updateTransaction = useCallback(
    (id: string, input: NewTransactionInput) => {
      const amount = roundMoney(Math.abs(input.amount))

      setState((current) => {
        const existing = current.transactions.find((item) => item.id === id)
        if (!existing) {
          return current
        }
        if (input.type === "transfer") {
          if (
            input.accountId === input.toAccountId ||
            !current.accounts.some(
              (account) => account.id === input.accountId
            ) ||
            !current.accounts.some(
              (account) => account.id === input.toAccountId
            )
          ) {
            return current
          }
        } else if (
          !current.accounts.some((account) => account.id === input.accountId)
        ) {
          return current
        }

        const next: Transaction = {
          ...existing,
          accountId: input.accountId,
          toAccountId:
            input.type === "transfer" ? input.toAccountId : undefined,
          name: input.name.trim(),
          category: input.category,
          type: input.type,
          amount,
          subCategory: input.type === "expense" ? input.subCategory : undefined,
          date:
            input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date)
              ? input.date
              : existing.date,
        }
        const deltas = transactionDeltas(next)
        for (const [accountId, change] of transactionDeltas(existing)) {
          deltas.set(accountId, (deltas.get(accountId) ?? 0) - change)
        }

        return {
          ...current,
          accounts: applyAccountDeltas(current.accounts, deltas),
          transactions: current.transactions.map((transaction) =>
            transaction.id === id ? next : transaction
          ),
        }
      })
    },
    []
  )

  const deleteTransaction = useCallback((id: string) => {
    setState((current) => {
      const existing = current.transactions.find((item) => item.id === id)
      if (!existing) {
        return current
      }
      const deltas = transactionDeltas(existing)
      for (const [accountId, change] of deltas) {
        deltas.set(accountId, -change)
      }

      return {
        ...current,
        accounts: applyAccountDeltas(current.accounts, deltas),
        transactions: current.transactions.filter((item) => item.id !== id),
      }
    })
  }, [])

  const addRecurringPayment = useCallback((input: NewRecurringPayment) => {
    const amount = roundMoney(Math.abs(input.amount))

    setState((current) => {
      if (input.kind !== "income" || input.accountId !== "") {
        if (
          !current.accounts.some((account) => account.id === input.accountId)
        ) {
          return current
        }
      }

      const category =
        input.kind === "debt"
          ? "Debt"
          : input.kind === "savings"
            ? "Savings"
            : input.category
      const payment: RecurringPayment = {
        id: makeId("rec"),
        name: input.name.trim(),
        amount,
        accountId: input.accountId,
        category,
        kind: input.kind,
        subCategory: input.kind === "income" ? undefined : input.subCategory,
        targetAccountId:
          input.kind === "debt" ||
          input.kind === "savings" ||
          input.kind === "income"
            ? input.targetAccountId || undefined
            : undefined,
        frequency: input.frequency,
        nextDate: input.nextDate,
        endDate: input.endDate,
      }

      return {
        ...current,
        categories: current.categories.includes(category)
          ? current.categories
          : [...current.categories, category],
        recurringPayments: [...current.recurringPayments, payment],
      }
    })
  }, [])

  const updateRecurringPayment = useCallback(
    (id: string, input: NewRecurringPayment) => {
      const amount = roundMoney(Math.abs(input.amount))

      setState((current) => {
        if (input.kind !== "income" || input.accountId !== "") {
          if (
            !current.accounts.some((account) => account.id === input.accountId)
          ) {
            return current
          }
        }
        if (!current.recurringPayments.some((payment) => payment.id === id)) {
          return current
        }

        const category =
          input.kind === "debt"
            ? "Debt"
            : input.kind === "savings"
              ? "Savings"
              : input.category

        return {
          ...current,
          categories: current.categories.includes(category)
            ? current.categories
            : [...current.categories, category],
          recurringPayments: current.recurringPayments.map((payment) =>
            payment.id === id
              ? {
                  ...payment,
                  name: input.name.trim(),
                  amount,
                  accountId: input.accountId,
                  category,
                  kind: input.kind,
                  targetAccountId:
                    input.kind === "debt" ||
                    input.kind === "savings" ||
                    input.kind === "income"
                      ? input.targetAccountId || undefined
                      : undefined,
                  frequency: input.frequency,
                  nextDate: input.nextDate,
                  endDate: input.endDate,
                }
              : payment
          ),
        }
      })
    },
    []
  )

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
      const isIncome = payment.kind === "income"
      if (
        !isIncome &&
        !current.accounts.some((account) => account.id === payment.accountId)
      ) {
        return current
      }

      const amount = roundMoney(Math.abs(payment.amount))
      const todayKey = toDateKey(new Date())
      const isLastPayment = Boolean(
        payment.endDate &&
          advanceDateKey(payment.nextDate, payment.frequency) > payment.endDate
      )
      const incomeAccountId =
        isIncome &&
        payment.targetAccountId &&
        current.accounts.some(
          (account) => account.id === payment.targetAccountId
        )
          ? payment.targetAccountId
          : ""
      const targetId =
        payment.kind === "debt" || payment.kind === "savings"
          ? payment.targetAccountId
          : undefined
      const movesToTarget =
        targetId !== undefined &&
        targetId !== payment.accountId &&
        current.accounts.some((account) => account.id === targetId)

      const transaction: Transaction = {
        id: makeId("txn"),
        accountId: isIncome ? incomeAccountId : payment.accountId,
        name: payment.name,
        category: payment.category,
        type: isIncome ? "income" : "expense",
        amount,
        subCategory: isIncome ? undefined : payment.subCategory,
        date: todayKey,
        recurringId: payment.id,
      }

      return {
        ...current,
        accounts: current.accounts.map((account) => {
          if (account.id === transaction.accountId) {
            return {
              ...account,
              balance: roundMoney(
                account.balance + (isIncome ? amount : -amount)
              ),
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
        recurringPayments: current.recurringPayments.flatMap((item) => {
          if (item.id !== id) {
            return [item]
          }
          if (isLastPayment) {
            return []
          }
          return [
            {
              ...item,
              lastPaidDate: todayKey,
              nextDate: advanceDateKey(item.nextDate, item.frequency),
            },
          ]
        }),
      }
    })
  }, [])

  const addAccount = useCallback((input: AccountInput) => {
    const account: Account = {
      id: makeId("acc"),
      name: input.name.trim(),
      type: input.type,
      balance: roundMoney(input.balance),
      last4: input.last4.trim(),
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
              type: input.type,
              balance: roundMoney(input.balance),
              last4: input.last4.trim(),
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
        (transaction) =>
          transaction.accountId !== id && transaction.toAccountId !== id
      ),
      recurringPayments: current.recurringPayments.filter(
        (payment) =>
          payment.accountId !== id && payment.targetAccountId !== id
      ),
    }))
  }, [])

  const addAccountType = useCallback((name: string) => {
    const clean = name.trim()
    if (!clean) {
      return
    }
    setState((current) => {
      if (
        current.accountTypes.some(
          (type) => type.name.toLowerCase() === clean.toLowerCase()
        )
      ) {
        return current
      }
      return {
        ...current,
        accountTypes: [
          ...current.accountTypes,
          { id: makeId("type"), name: clean },
        ],
      }
    })
  }, [])

  const renameAccountType = useCallback((id: string, name: string) => {
    const clean = name.trim()
    if (!clean) {
      return
    }
    setState((current) => {
      if (!current.accountTypes.some((type) => type.id === id)) {
        return current
      }
      if (
        current.accountTypes.some(
          (type) =>
            type.id !== id &&
            type.name.toLowerCase() === clean.toLowerCase()
        )
      ) {
        return current
      }
      return {
        ...current,
        accountTypes: current.accountTypes.map((type) =>
          type.id === id ? { ...type, name: clean } : type
        ),
      }
    })
  }, [])

  const deleteAccountType = useCallback((id: string) => {
    setState((current) => {
      if (current.accountTypes.length <= 1) {
        return current
      }
      if (current.accounts.some((account) => account.type === id)) {
        return current
      }
      return {
        ...current,
        accountTypes: current.accountTypes.filter((type) => type.id !== id),
      }
    })
  }, [])

  const updateProfile = useCallback((profile: Partial<Profile>) => {
    setState((current) => ({
      ...current,
      profile: {
        name:
          profile.name !== undefined
            ? profile.name.trim()
            : current.profile.name,
        email:
          profile.email !== undefined
            ? profile.email.trim()
            : current.profile.email,
        photo:
          profile.photo !== undefined
            ? profile.photo
            : current.profile.photo,
      },
    }))
  }, [])

  const updatePreferences = useCallback((patch: Partial<Preferences>) => {
    setState((current) => ({
      ...current,
      preferences: { ...current.preferences, ...patch },
    }))
  }, [])

  const updateMonthlyBudget = useCallback((value: number) => {
    if (!Number.isFinite(value) || value < 0) {
      return
    }
    setState((current) => ({ ...current, monthlyBudget: value }))
  }, [])

  const updateBudgetGroups = useCallback((groups: BudgetGroup[]) => {
    setState((current) => ({ ...current, budgetGroups: groups }))
  }, [])

  const addCategory = useCallback((name: string) => {
    const clean = name.trim()
    if (!clean) {
      return
    }
    setState((current) => {
      if (
        current.categories.some(
          (category) => category.toLowerCase() === clean.toLowerCase()
        )
      ) {
        return current
      }
      return { ...current, categories: [...current.categories, clean] }
    })
  }, [])

  const renameCategory = useCallback((oldName: string, newName: string) => {
    const clean = newName.trim()
    if (!clean || clean === oldName) {
      return
    }
    setState((current) => {
      if (!current.categories.includes(oldName)) {
        return current
      }
      if (
        current.categories.some(
          (category) =>
            category !== oldName &&
            category.toLowerCase() === clean.toLowerCase()
        )
      ) {
        return current
      }
      return {
        ...current,
        categories: current.categories.map((category) =>
          category === oldName ? clean : category
        ),
        transactions: current.transactions.map((transaction) =>
          transaction.category === oldName
            ? { ...transaction, category: clean }
            : transaction
        ),
        recurringPayments: current.recurringPayments.map((payment) =>
          payment.category === oldName ? { ...payment, category: clean } : payment
        ),
        budgetGroups: current.budgetGroups.map((group) => ({
          ...group,
          categories: group.categories.map((category) =>
            category === oldName ? clean : category
          ),
        })),
      }
    })
  }, [])

  const deleteCategory = useCallback((name: string) => {
    setState((current) => {
      if (current.categories.length <= 1) {
        return current
      }
      if (!current.categories.includes(name)) {
        return current
      }
      const inUse =
        current.transactions.some((transaction) => transaction.category === name) ||
        current.recurringPayments.some((payment) => payment.category === name)
      if (inUse) {
        return current
      }
      return {
        ...current,
        categories: current.categories.filter((category) => category !== name),
        budgetGroups: current.budgetGroups.map((group) => ({
          ...group,
          categories: group.categories.filter((category) => category !== name),
        })),
      }
    })
  }, [])

  const resetData = useCallback(() => {
    setState(createInitialState())
  }, [])

  const resetAllData = useCallback(() => {
    setState(createEmptyState())
  }, [])

  const importData = useCallback((raw: unknown) => {
    const next = parseState(raw)
    if (!next) {
      return false
    }
    setState(next)
    return true
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const mod = await import("./firebase")
    signInActionRef.current = true
    try {
      await mod.signInWithEmail(email.trim(), password)
    } catch (error) {
      signInActionRef.current = false
      throw error
    }
  }, [])

  const signUp = useCallback(
    async (email: string, password: string, name: string) => {
      const mod = await import("./firebase")
      const user = await mod.signUpWithEmail(
        email.trim(),
        password,
        name.trim()
      )
      setState((current) => ({
        ...current,
        profile: {
          name: name.trim() || current.profile.name,
          email: user.email || current.profile.email,
        },
      }))
    },
    []
  )

  const signOut = useCallback(async () => {
    const mod = await import("./firebase")
    await mod.signOutCloud()
  }, [])

  const resolveCloudReplace = useCallback(
    (accept: boolean) => {
      const pending = pendingCloudReplace
      if (!pending || !cloudUser) {
        return
      }
      if (accept) {
        const payload = JSON.stringify(pending)
        lastSyncedRef.current = payload
        writeSyncMarker(cloudUser.uid, payload)
        setState(pending)
      } else {
        // Keep local data and push it to the cloud so they stay in sync.
        const local = stateRef.current
        const payload = JSON.stringify(local)
        lastSyncedRef.current = payload
        writeSyncMarker(cloudUser.uid, payload)
        void import("./firebase")
          .then((mod) => mod.saveCloudState(cloudUser.uid, local))
          .catch(() => setSyncState("error"))
      }
      setPendingCloudReplaceState(null)
      setSyncedUid(cloudUser.uid)
      setSyncState("synced")
    },
    [pendingCloudReplace, cloudUser]
  )

  const value = useMemo<FinanceContextValue>(
    () => ({
      ...state,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addRecurringPayment,
      updateRecurringPayment,
      deleteRecurringPayment,
      recordRecurringPayment,
      addAccount,
      updateAccount,
      deleteAccount,
      addAccountType,
      renameAccountType,
      deleteAccountType,
      updateProfile,
      updatePreferences,
      addCategory,
      renameCategory,
      deleteCategory,
      updateMonthlyBudget,
      updateBudgetGroups,
      resetData,
      resetAllData,
      importData,
      cloudUser,
      cloudStatus,
      pendingCloudReplace,
      resolveCloudReplace,
      signIn,
      signUp,
      signOut,
    }),
    [
      state,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addRecurringPayment,
      updateRecurringPayment,
      deleteRecurringPayment,
      recordRecurringPayment,
      addAccount,
      updateAccount,
      deleteAccount,
      addAccountType,
      renameAccountType,
      deleteAccountType,
      updateProfile,
      updatePreferences,
      addCategory,
      renameCategory,
      deleteCategory,
      updateMonthlyBudget,
      updateBudgetGroups,
      resetData,
      resetAllData,
      importData,
      cloudUser,
      cloudStatus,
      pendingCloudReplace,
      resolveCloudReplace,
      signIn,
      signUp,
      signOut,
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
  options: { hide?: boolean; decimals?: number; from?: CurrencyCode } = {}
): string {
  if (options.hide) {
    return "••••••"
  }

  const from = options.from ?? "USD"
  const { locale, rate } = CURRENCIES[currency]
  const fromRate = CURRENCIES[from]?.rate ?? 1
  const decimals = options.decimals ?? 2

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount * (rate / fromRate))
}

export function formatSigned(
  amount: number,
  currency: CurrencyCode,
  options: { hide?: boolean; decimals?: number; from?: CurrencyCode } = {}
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
