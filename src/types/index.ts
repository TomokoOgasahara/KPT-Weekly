export type Priority = 'high' | 'medium' | 'low'
export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'carried_over'

export interface WeeklyReflection {
  id: string
  weekStartDate: string
  rawKeep: string
  rawProblem: string
  rawTry: string
  polishedReflection: string
  feedback: string        // JSON文字列 string[]
  nextFocus: string
  createdAt: string
  updatedAt: string
}

export interface Task {
  id: string
  weekReflectionId: string
  title: string
  description: string
  dueDate: string
  priority: Priority
  status: TaskStatus
  progress: number
  reviewComment: string
}

// ── AI レスポンス型 ──────────────────────────────────────────────

export interface AIPolishResult {
  polished: string
  feedback: string[]
  nextFocus: string
}

export interface AITaskResult {
  title: string
  description: string
  dueDate: string
  priority: Priority
}

export interface AIWeekSummaryResult {
  summary: string
}
