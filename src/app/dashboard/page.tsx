'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Pencil, CalendarDays, CheckSquare, ArrowRight } from 'lucide-react'
import { getReflections, getTasks } from '@/lib/storage'
import { WeeklyReflection, Task } from '@/types'

export default function DashboardPage() {
  const [reflections, setReflections] = useState<WeeklyReflection[]>([])
  const [tasks, setTasks] = useState<Task[]>([])

  useEffect(() => {
    setReflections(getReflections().slice(0, 5))
    setTasks(getTasks())
  }, [])

  const incompleteTasks = tasks.filter(t => t.status !== 'done').slice(0, 5)
  const doneTasks = tasks.filter(t => t.status === 'done').length
  const totalTasks = tasks.length
  const pct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0
  const r = 34
  const circ = 2 * Math.PI * r
  const dash = circ - (pct / 100) * circ

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="page-title">ダッシュボード</h1>
            <p className="page-sub">今週の進捗と過去の振り返り</p>
          </div>
          <Link href="/kpt" className="btn btn-primary"><Pencil size={15} aria-hidden />今週を振り返る</Link>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="card" style={{ margin: 0 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>今週の達成率</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <svg width="80" height="80" viewBox="0 0 80 80" aria-label={`達成率${pct}%`}>
              <circle cx="40" cy="40" r={r} fill="none" stroke="#E5E7EB" strokeWidth="6" />
              <circle cx="40" cy="40" r={r} fill="none" stroke="#6366F1" strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${circ.toFixed(1)}`}
                strokeDashoffset={`${dash.toFixed(1)}`}
                transform="rotate(-90 40 40)" />
              <text x="40" y="40" textAnchor="middle" dominantBaseline="central" fill="#1A1A1A" fontSize="15" fontWeight="500">{pct}%</text>
            </svg>
            <div>
              <div style={{ fontSize: 20, fontWeight: 500 }}>{doneTasks}/{totalTasks}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>タスク完了</div>
            </div>
          </div>
        </div>
        <div className="card" style={{ margin: 0 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>振り返り回数</div>
          <div style={{ fontSize: 28, fontWeight: 500 }}>{reflections.length}</div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>通算</div>
        </div>
        <div className="card" style={{ margin: 0 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>未着手タスク</div>
          <div style={{ fontSize: 28, fontWeight: 500 }}>{tasks.filter(t => t.status === 'todo').length}</div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>件</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div>
          <div style={{ fontWeight: 500, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckSquare size={15} aria-hidden style={{ color: 'var(--text-muted)' }} />
            今週のタスク
          </div>
          {incompleteTasks.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: 14 }}>
              タスクがありません<br />
              <Link href="/kpt" className="btn btn-primary btn-sm" style={{ marginTop: '1rem', display: 'inline-flex' }}>振り返りを始める</Link>
            </div>
          ) : incompleteTasks.map(t => (
            <div key={t.id} className="task-item" style={{ flexDirection: 'column', gap: 6 }}>
              <div style={{ fontWeight: 500, fontSize: 14 }}>{t.title}</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className={`tag tag-${t.priority}`}>{({ high: '高', medium: '中', low: '低' } as Record<string, string>)[t.priority]}</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.dueDate}</span>
              </div>
            </div>
          ))}
          {incompleteTasks.length > 0 && (
            <Link href="/tasks" className="btn btn-sm" style={{ marginTop: '.25rem' }}>
              <ArrowRight size={13} aria-hidden />すべて見る
            </Link>
          )}
        </div>

        <div>
          <div style={{ fontWeight: 500, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <CalendarDays size={15} aria-hidden style={{ color: 'var(--text-muted)' }} />
            過去の振り返り
          </div>
          {reflections.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: 14 }}>
              まだ振り返りがありません
            </div>
          ) : reflections.map(r => (
            <Link key={r.id} href={`/ai?id=${r.id}`} style={{ textDecoration: 'none' }}>
              <div className="card" style={{ cursor: 'pointer', marginBottom: '.75rem' }}>
                <div className="week-badge" style={{ marginBottom: 6 }}>{r.weekStartDate}</div>
                <div style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.5 }}>
                  {r.polishedReflection ? r.polishedReflection.slice(0, 80) + '...' : r.rawKeep.slice(0, 80) + '...'}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
