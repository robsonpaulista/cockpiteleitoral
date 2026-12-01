export type ActivityModule = 'resultados' | 'comparativos' | 'evolucao' | 'cidade'

export interface UserConsultationRecord {
  id: string
  module: ActivityModule
  title: string
  context: string
  href: string
  sq?: string
  timestamp: number
}

const RECENT_PREFIX = 'cx_recent_queries_v1:'
const SAVED_PREFIX = 'cx_saved_queries_v1:'
const MAX_RECENT_ITEMS = 12
const MAX_SAVED_ITEMS = 24
const ACTIVITY_EVENT = 'cx:user-activity-changed'

function safeStorageKey(prefix: string, userId: string): string {
  return `${prefix}${userId}`
}

function readList(key: string): UserConsultationRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is UserConsultationRecord =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as UserConsultationRecord).id === 'string' &&
        typeof (item as UserConsultationRecord).title === 'string' &&
        typeof (item as UserConsultationRecord).href === 'string',
    )
  } catch {
    return []
  }
}

function writeList(key: string, items: UserConsultationRecord[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(items))
    window.dispatchEvent(new CustomEvent(ACTIVITY_EVENT))
  } catch {
    // Storage indisponível (modo privado restrito)
  }
}

export function getRecentConsultations(userId?: string | null): UserConsultationRecord[] {
  if (!userId) return []
  return readList(safeStorageKey(RECENT_PREFIX, userId))
}

export function recordRecentConsultation(
  userId: string | null | undefined,
  entry: Omit<UserConsultationRecord, 'timestamp'>,
): void {
  if (!userId) return
  const key = safeStorageKey(RECENT_PREFIX, userId)
  const existing = readList(key).filter((item) => item.id !== entry.id && item.href !== entry.href)
  const next: UserConsultationRecord[] = [
    { ...entry, timestamp: Date.now() },
    ...existing,
  ].slice(0, MAX_RECENT_ITEMS)
  writeList(key, next)
}

export function removeRecentConsultation(
  userId: string | null | undefined,
  id: string,
): void {
  if (!userId) return
  const key = safeStorageKey(RECENT_PREFIX, userId)
  const existing = readList(key)
  writeList(
    key,
    existing.filter((item) => item.id !== id),
  )
}

export function clearRecentConsultations(userId: string | null | undefined): void {
  if (!userId) return
  writeList(safeStorageKey(RECENT_PREFIX, userId), [])
}

export function getSavedConsultations(userId?: string | null): UserConsultationRecord[] {
  if (!userId) return []
  return readList(safeStorageKey(SAVED_PREFIX, userId))
}

export function isConsultationSaved(userId: string | null | undefined, id: string): boolean {
  if (!userId) return false
  return getSavedConsultations(userId).some((item) => item.id === id)
}

export function toggleSavedConsultation(
  userId: string | null | undefined,
  entry: Omit<UserConsultationRecord, 'timestamp'>,
): boolean {
  if (!userId) return false
  const key = safeStorageKey(SAVED_PREFIX, userId)
  const existing = readList(key)
  const exists = existing.some((item) => item.id === entry.id)

  if (exists) {
    writeList(
      key,
      existing.filter((item) => item.id !== entry.id),
    )
    return false
  }

  const next: UserConsultationRecord[] = [
    { ...entry, timestamp: Date.now() },
    ...existing,
  ].slice(0, MAX_SAVED_ITEMS)
  writeList(key, next)
  return true
}

export function removeSavedConsultation(userId: string | null | undefined, id: string): void {
  if (!userId) return
  const key = safeStorageKey(SAVED_PREFIX, userId)
  const existing = readList(key)
  writeList(
    key,
    existing.filter((item) => item.id !== id),
  )
}

export function clearUserActivity(userId?: string | null): void {
  if (typeof window === 'undefined' || !userId) return
  try {
    window.localStorage.removeItem(safeStorageKey(RECENT_PREFIX, userId))
    window.localStorage.removeItem(safeStorageKey(SAVED_PREFIX, userId))
    window.dispatchEvent(new CustomEvent(ACTIVITY_EVENT))
  } catch {
    // Ignora falhas de storage no logout
  }
}

export function subscribeUserActivity(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const handler = () => callback()
  window.addEventListener(ACTIVITY_EVENT, handler)
  window.addEventListener('storage', handler)
  return () => {
    window.removeEventListener(ACTIVITY_EVENT, handler)
    window.removeEventListener('storage', handler)
  }
}
