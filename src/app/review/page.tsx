'use client'
import { useState, useEffect } from 'react'
import { Task } from '@/types'
import { Sparkles, Save, Pencil } from 'lucide-react'
import Link from 'next/link'
import { getTasks, saveTasks, getReflections } from '@/lib/storage'

export default function ReviewPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [summary, setSummary] = useState('')
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setTasks(getTasks())
  }, [])

  function updateTaskField(id: string, field: string, value: string | number) {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, [field]: value } : t))
  }

  function saveReview() {
    saveTasks(tasks)
    alert('レビューを保存しました')
  }

  async function genSummary() {
    setGenerating(true)
    setError('')
    try {
      const reflections = getReflections()
      const latestReflectionId = tasks[0]?.weekReflectionId
      const reflection = reflections.find(r => r.id === latestReflectionId)

      const res = await fetch('/api/ai/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks,
          polishedReflection: reflection?.polishedReflection ?? '',
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? `HTTP ${res.status}`)
      }
      const result = await res.json()
      setSummary(result.summary)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'サマリー生成に失敗しました')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">週末レビュー</h1>
        <p className="page-sub">各タスクの達成度とコメントを記録します</p>
      </div>

      {tasks.length === 0 ? (
        <div className="empty-state">
          <p>タスクがありません</p>
        </div>
      ) : tasks.map(t => (
        <div key={t.id} className="card">
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: '.75rem' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: 15 }}>{t.title}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{t.description}</div>
            </div>
            <select
              value={t.status}
              onChange={e => updateTaskField(t.id, 'status', e.target.value)}
            >
              {[['todo','未着手'],['in_progress','進行中'],['done','完了'],['carried_over','持ち越し']].map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <label style={{ marginBottom: 0 }}>達成度</label>
              <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--accent)' }}>{t.progress}%</span>
            </div>
            <input
              type="range" min="0" max="100" step="5"
              value={t.progress}
              onChange={e => updateTaskField(t.id, 'progress', parseInt(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent)' }}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>コメント</label>
            <textarea
              rows={2}
              placeholder="気づきや次回への申し送りを..."
              value={t.reviewComment || ''}
              onChange={e => updateTaskField(t.id, 'reviewComment', e.target.value)}
            />
          </div>
        </div>
      ))}

      {tasks.length > 0 && (
        <>
          <hr className="divider" />
          {error && (
            <div style={{ background: 'var(--danger-light)', color: 'var(--danger)', padding: '12px 16px', borderRadius: 8, marginBottom: '1rem', fontSize: 14 }}>
              ⚠️ {error}
            </div>
          )}
          <div className="btn-group">
            <button className="btn btn-primary" onClick={genSummary} disabled={generating}>
              <Sparkles size={14} aria-hidden />
              {generating ? '生成中...' : '週次サマリーをAI生成 ↗'}
            </button>
            <button className="btn" onClick={saveReview}><Save size={14} aria-hidden />レビューを保存</button>
          </div>
        </>
      )}

      {summary && (
        <div style={{ marginTop: '1.5rem' }}>
          <div className="ai-block">
            <div className="ai-block-title"><Sparkles size={11} aria-hidden /> 週次サマリー（AI生成）</div>
            <p style={{ fontSize: 14, lineHeight: 1.7, whiteSpace: 'pre-line' }}>{summary}</p>
          </div>
          <div className="btn-group" style={{ marginTop: '1rem' }}>
            <Link href="/kpt" className="btn btn-primary"><Pencil size={14} aria-hidden />来週の振り返りを始める</Link>
          </div>
        </div>
      )}

      <div className="api-hint">
        ℹ️ サマリーはサーバー経由で Gemini API（gemini-2.5-flash）を呼び出しています。<code>.env.local</code> に <code>GEMINI_API_KEY</code> を設定してください。
      </div>
    </div>
  )
}
