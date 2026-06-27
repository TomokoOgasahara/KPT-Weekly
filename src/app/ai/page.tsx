'use client'
import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Sparkles, Save, Trash2, Target } from 'lucide-react'
import { getReflection, updateReflection, replaceTasksForReflection } from '@/lib/storage'
import { WeeklyReflection, Task, Priority } from '@/types'

function AIPageInner() {
  const params = useSearchParams()
  const router = useRouter()
  const id = params.get('id')

  const [reflection, setReflection] = useState<WeeklyReflection | null>(null)
  const [polished, setPolished] = useState('')
  const [feedback, setFeedback] = useState<string[]>([])
  const [nextFocus, setNextFocus] = useState('')
  const [taskDraft, setTaskDraft] = useState<Array<Partial<Task>>>([])
  const [tab, setTab] = useState<'polish' | 'tasks'>('polish')
  const [loading, setLoading] = useState(false)
  const [savingTasks, setSavingTasks] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    const data = getReflection(id)
    if (!data) return
    setReflection(data)
    if (data.polishedReflection) {
      setPolished(data.polishedReflection)
      setNextFocus(data.nextFocus ?? '')
      try { setFeedback(JSON.parse(data.feedback || '[]')) } catch { setFeedback([]) }
    }
  }, [id])

  async function runPolish() {
    if (!reflection) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/ai/polish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keep: reflection.rawKeep,
          problem: reflection.rawProblem,
          tryText: reflection.rawTry,
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? `HTTP ${res.status}`)
      }
      const result = await res.json()
      setPolished(result.polished ?? '')
      setFeedback(result.feedback ?? [])
      setNextFocus(result.nextFocus ?? '')
      updateReflection(reflection.id, {
        polishedReflection: result.polished ?? '',
        feedback: JSON.stringify(result.feedback ?? []),
        nextFocus: result.nextFocus ?? '',
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : '清書に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  async function runGenerateTasks() {
    if (!reflection) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/ai/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tryText: reflection.rawTry,
          weekStartDate: reflection.weekStartDate,
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? `HTTP ${res.status}`)
      }
      const result = await res.json()
      setTaskDraft((result.tasks ?? []).map((t: Partial<Task>, i: number) => ({ ...t, id: String(i) })))
      setTab('tasks')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'タスク生成に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  function saveTasksToStorage() {
    if (!reflection) return
    setSavingTasks(true)
    try {
      const tasksToSave = taskDraft.map(t => ({
        weekReflectionId: reflection.id,
        title: t.title || '',
        description: t.description || '',
        dueDate: t.dueDate || '',
        priority: (t.priority || 'medium') as Priority,
        status: 'todo' as const,
        progress: 0,
        reviewComment: '',
      }))
      replaceTasksForReflection(reflection.id, tasksToSave)
      router.push('/tasks')
    } finally {
      setSavingTasks(false)
    }
  }

  function updateDraft(index: number, field: string, value: string) {
    setTaskDraft((prev: Array<Partial<Task>>) =>
      prev.map((t: Partial<Task>, i: number) => (i === index ? { ...t, [field]: value } : t))
    )
  }

  function removeDraft(index: number) {
    setTaskDraft((prev: Array<Partial<Task>>) =>
      prev.filter((_: Partial<Task>, i: number) => i !== index)
    )
  }

  if (!id) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">AIフィードバック</h1>
        </div>
        <div className="empty-state">
          <p>KPTを入力・保存してからこのページに来てください。</p>
          <br />
          <a href="/kpt" className="btn btn-primary">KPTを入力する</a>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">AIフィードバック</h1>
        <p className="page-sub">{reflection?.weekStartDate} 週の振り返り</p>
      </div>

      <div style={{ display: 'flex', gap: 2, background: 'var(--surface-2)', borderRadius: 9, padding: 3, marginBottom: '1.5rem' }}>
        {(['polish', 'tasks'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            flex: 1, textAlign: 'center', padding: '6px', borderRadius: 7,
            fontSize: 13, fontWeight: 500, cursor: 'pointer', border: 'none',
            background: tab === t ? 'var(--surface)' : 'none',
            color: tab === t ? 'var(--text)' : 'var(--text-muted)',
            transition: 'all .15s',
          }}>
            {t === 'polish' ? '清書・フィードバック' : 'タスク候補'}
          </button>
        ))}
      </div>

      {error && (
        <div style={{ background: '#FEF2F2', color: '#DC2626', padding: '12px 16px', borderRadius: 8, marginBottom: '1rem', fontSize: 14 }}>
          ⚠️ {error}
        </div>
      )}

      {tab === 'polish' && (
        <div>
          {!polished ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <button className="btn btn-primary" onClick={runPolish} disabled={loading}>
                <Sparkles size={14} aria-hidden />
                {loading ? 'Geminiが清書中...' : 'AIで清書・フィードバックを生成 ↗'}
              </button>
            </div>
          ) : (
            <>
              <div className="card" style={{ borderLeft: '3px solid var(--accent)' }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)', marginBottom: '.5rem', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Sparkles size={12} aria-hidden /> AI清書
                </div>
                <p style={{ fontSize: 14, lineHeight: 1.7, whiteSpace: 'pre-line' }}>{polished}</p>
              </div>

    {feedback.length > 0 && (
  <>
    <div style={{ fontWeight: 500, marginBottom: '1rem' }}>
      建設的フィードバック
    </div>

    {feedback.map((f, i) => (
      <div
        key={i}
        style={{
          marginBottom: '1rem',
          padding: '12px 16px',
          background: '#f8fafc',
          borderRadius: 8,
          fontSize: 14,
          lineHeight: 1.8,
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
        }}
      >
        {f}
      </div>
    ))}
  </>
)}

              {nextFocus && (
                <div className="ai-block" style={{ marginTop: '1rem' }}>
                  <div className="ai-block-title">
                    <Target size={11} aria-hidden /> 来週意識するとよいこと
                  </div>
                  <p style={{ fontSize: 14, lineHeight: 1.6 }}>{nextFocus}</p>
                </div>
              )}

              <hr className="divider" />
              <div className="btn-group">
                <button className="btn btn-primary" onClick={runGenerateTasks} disabled={loading}>
                  <Sparkles size={14} aria-hidden />
                  {loading ? '生成中...' : 'Tryからタスクを生成 ↗'}
                </button>
                <button className="btn" onClick={runPolish} disabled={loading}>
                  再生成
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'tasks' && (
        <div>
          {taskDraft.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <button className="btn btn-primary" onClick={runGenerateTasks} disabled={loading}>
                <Sparkles size={14} aria-hidden />
                {loading ? 'Geminiが生成中...' : 'Tryからタスクを生成 ↗'}
              </button>
            </div>
          ) : (
            <>
              <div className="ai-block">
                <div className="ai-block-title"><Sparkles size={11} aria-hidden /> Tryからタスク候補を生成しました</div>
                <p style={{ fontSize: 14 }}>編集・削除してからタスクリストに保存できます。</p>
              </div>
              {taskDraft.map((t, i) => (
                <div key={i} className="task-item" style={{ flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <input type="text" value={t.title || ''} onChange={e => updateDraft(i, 'title', e.target.value)} style={{ fontWeight: 500, flex: 1 }} />
                    <button className="btn btn-sm btn-danger" onClick={() => removeDraft(i)}><Trash2 size={13} aria-hidden /></button>
                  </div>
                  <textarea rows={2} value={t.description || ''} onChange={e => updateDraft(i, 'description', e.target.value)} style={{ fontSize: 13 }} />
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <label>期限</label>
                      <input type="date" value={t.dueDate || ''} onChange={e => updateDraft(i, 'dueDate', e.target.value)} style={{ width: 'auto' }} />
                    </div>
                    <div>
                      <label>優先度</label>
                      <select value={t.priority || 'medium'} onChange={e => updateDraft(i, 'priority', e.target.value)}>
                        <option value="high">高</option>
                        <option value="medium">中</option>
                        <option value="low">低</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
              <div className="btn-group">
                <button className="btn btn-primary" onClick={saveTasksToStorage} disabled={savingTasks}>
                  <Save size={14} aria-hidden />
                  {savingTasks ? '保存中...' : 'タスクリストに保存'}
                </button>
                <button className="btn" onClick={runGenerateTasks} disabled={loading}>
                  再生成
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <div className="api-hint">
        ℹ️ AI処理はサーバー経由で Gemini API（{MODEL_NAME_DISPLAY}）を呼び出しています。<code>.env.local</code> に <code>GEMINI_API_KEY</code> を設定してください。
      </div>
    </div>
  )
}

const MODEL_NAME_DISPLAY = 'gemini-2.5-flash'

export default function AIPage() {
  return (
    <Suspense fallback={<div className="page-header"><h1 className="page-title">AIフィードバック</h1></div>}>
      <AIPageInner />
    </Suspense>
  )
}
