/**
 * storage.ts — LocalStorage ベースのストレージサービス
 *
 * 将来 Supabase へ差し替える際はこのファイルだけを変更します。
 * 画面コンポーネントは常にこのファイルの関数を呼び出してください。
 */

import { WeeklyReflection, Task } from '@/types'

const REFLECTIONS_KEY = 'kpt-weekly-reflections'
const TASKS_KEY = 'kpt-weekly-tasks'

// ── ヘルパー ─────────────────────────────────────────────────────

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2)
}

function now(): string {
  return new Date().toISOString()
}

function readReflections(): WeeklyReflection[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(REFLECTIONS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeReflections(data: WeeklyReflection[]): void {
  localStorage.setItem(REFLECTIONS_KEY, JSON.stringify(data))
}

function readTasks(): Task[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(TASKS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeTasks(data: Task[]): void {
  localStorage.setItem(TASKS_KEY, JSON.stringify(data))
}

// ── WeeklyReflection CRUD ────────────────────────────────────────

/** 全振り返りを updatedAt 降順で取得 */
export function getReflections(): WeeklyReflection[] {
  return readReflections().sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  )
}

/** ID で振り返りを取得 */
export function getReflection(id: string): WeeklyReflection | undefined {
  return readReflections().find(r => r.id === id)
}

/** 振り返りを保存（新規 or 更新）。同じ週の weekStartDate は1件のみ */
export function saveReflection(
  data: Omit<WeeklyReflection, 'id' | 'createdAt' | 'updatedAt'>
): WeeklyReflection {
  const all = readReflections()
  const existing = all.find(r => r.weekStartDate === data.weekStartDate)

  if (existing) {
    // 同じ週のデータが既にある → 更新
    const updated: WeeklyReflection = { ...existing, ...data, updatedAt: now() }
    writeReflections(all.map(r => r.id === existing.id ? updated : r))
    return updated
  }

  const newRecord: WeeklyReflection = {
    ...data,
    id: generateId(),
    createdAt: now(),
    updatedAt: now(),
  }
  writeReflections([...all, newRecord])
  return newRecord
}

/** 振り返りを更新 */
export function updateReflection(
  id: string,
  data: Partial<Omit<WeeklyReflection, 'id' | 'createdAt'>>
): WeeklyReflection {
  const all = readReflections()
  const idx = all.findIndex(r => r.id === id)
  if (idx === -1) throw new Error(`Reflection not found: ${id}`)
  const updated: WeeklyReflection = { ...all[idx], ...data, updatedAt: now() }
  all[idx] = updated
  writeReflections(all)
  return updated
}

/** 振り返りを削除 */
export function deleteReflection(id: string): void {
  writeReflections(readReflections().filter(r => r.id !== id))
  writeTasks(readTasks().filter(t => t.weekReflectionId !== id))
}

// ── Task CRUD ────────────────────────────────────────────────────

/** 全タスクを取得（weekReflectionId でフィルタ可能）*/
export function getTasks(weekReflectionId?: string): Task[] {
  const all = readTasks()
  return weekReflectionId ? all.filter(t => t.weekReflectionId === weekReflectionId) : all
}

/** タスクを保存（配列まるごと上書き） */
export function saveTasks(tasks: Task[]): void {
  writeTasks(tasks)
}

/** 新規タスクを追加 */
export function addTask(data: Omit<Task, 'id'>): Task {
  const newTask: Task = { ...data, id: generateId() }
  writeTasks([...readTasks(), newTask])
  return newTask
}

/** タスクを更新 */
export function updateTask(id: string, data: Partial<Omit<Task, 'id'>>): Task {
  const all = readTasks()
  const idx = all.findIndex(t => t.id === id)
  if (idx === -1) throw new Error(`Task not found: ${id}`)
  const updated: Task = { ...all[idx], ...data }
  all[idx] = updated
  writeTasks(all)
  return updated
}

/** タスクを削除 */
export function deleteTask(id: string): void {
  writeTasks(readTasks().filter(t => t.id !== id))
}

/** 指定 reflectionId のタスクを全件削除して新規に挿入 */
export function replaceTasksForReflection(
  weekReflectionId: string,
  newTasks: Omit<Task, 'id'>[]
): Task[] {
  const others = readTasks().filter(t => t.weekReflectionId !== weekReflectionId)
  const created: Task[] = newTasks.map(t => ({ ...t, id: generateId() }))
  writeTasks([...others, ...created])
  return created
}

/** 全データを削除（デバッグ用） */
export function clearAll(): void {
  localStorage.removeItem(REFLECTIONS_KEY)
  localStorage.removeItem(TASKS_KEY)
}
