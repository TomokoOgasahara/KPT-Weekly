'use client'
import { useState, useEffect } from 'react'
import { Task, TaskStatus } from '@/types'
import { BarChart2, Calendar } from 'lucide-react'
import Link from 'next/link'
import { getTasks, updateTask } from '@/lib/storage'

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: '未着手', in_progress: '進行中', done: '完了', carried_over: '持ち越し',
}
const STATUS_CLASS: Record<TaskStatus, string> = {
  todo: 'tag-todo', in_progress: 'tag-inprogress', done: 'tag-done', carried_over: 'tag-carried',
}
const PRIORITY_LABEL: Record<string, string> = { high: '高', medium: '中', low: '低' }

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])

  useEffect(() => {
    setTasks(getTasks())
  }, [])

  function changeStatus(id: string, status: TaskStatus) {
    const updated = updateTask(id, {
      status,
      progress: status === 'done' ? 100 : undefined,
    })
    setTasks(prev => prev.map(t => t.id === id ? updated : t))
  }

  const grouped = (['todo', 'in_progress', 'done', 'carried_over'] as TaskStatus[]).map(s => ({
    status: s,
    tasks: tasks.filter(t => t.status === s),
  })).filter(g => g.tasks.length > 0)

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="page-title">タスク管理</h1>
            <p className="page-sub">今週のタスク一覧</p>
          </div>
          <Link href="/review" className="btn btn-primary"><BarChart2 size={15} aria-hidden />週末レビューへ</Link>
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="empty-state">
          <p>タスクがありません。AIフィードバック画面でタスクを生成してください。</p>
          <br />
          <Link href="/ai" className="btn btn-primary">AIフィードバックへ</Link>
        </div>
      ) : grouped.map(({ status, tasks: group }) => (
        <div key={status} style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '.75rem' }}>
            <span className={`tag ${STATUS_CLASS[status]}`}>{STATUS_LABELS[status]}</span>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{group.length}件</span>
          </div>
          {group.map(t => (
            <div key={t.id} className="task-item">
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 14, textDecoration: t.status === 'done' ? 'line-through' : 'none', color: t.status === 'done' ? 'var(--text-muted)' : 'var(--text)' }}>{t.title}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{t.description}</div>
                  </div>
                  <select
                    value={t.status}
                    onChange={e => changeStatus(t.id, e.target.value as TaskStatus)}
                    style={{ flexShrink: 0 }}
                  >
                    {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6, flexWrap: 'wrap' }}>
                  <span className={`tag tag-${t.priority}`}>{PRIORITY_LABEL[t.priority]}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Calendar size={11} aria-hidden />{t.dueDate}
                  </span>
                </div>
                <div className="progress-bar-wrap">
                  <div className="progress-bar" style={{ width: `${t.progress}%` }} />
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>{t.progress}%</div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
