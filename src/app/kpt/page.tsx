'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ThumbsUp, AlertCircle, Rocket, Save, Sparkles } from 'lucide-react'
import { saveReflection, getReflections } from '@/lib/storage'
import { WeeklyReflection } from '@/types'

function getThisWeekMonday(): string {
  const today = new Date()
  const monday = new Date(today)
  monday.setDate(today.getDate() - today.getDay() + 1)
  return monday.toISOString().split('T')[0]
}

export default function KPTPage() {
  const router = useRouter()
  const weekStartDate = getThisWeekMonday()

  const [keep, setKeep] = useState('')
  const [problem, setProblem] = useState('')
  const [tryText, setTryText] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [existingId, setExistingId] = useState<string | null>(null)

  useEffect(() => {
    // 同じ週の既存データをロード
    const all = getReflections()
    const existing = all.find((r: WeeklyReflection) => r.weekStartDate === weekStartDate)
    if (existing) {
      setKeep(existing.rawKeep)
      setProblem(existing.rawProblem)
      setTryText(existing.rawTry)
      setExistingId(existing.id)
      setSaved(true)
    }
  }, [weekStartDate])

  function save(andGoToAI = false) {
    setSaving(true)
    try {
      const record = saveReflection({
        weekStartDate,
        rawKeep: keep,
        rawProblem: problem,
        rawTry: tryText,
        polishedReflection: existingId
          ? (getReflections().find(r => r.id === existingId)?.polishedReflection ?? '')
          : '',
        feedback: existingId
          ? (getReflections().find(r => r.id === existingId)?.feedback ?? '')
          : '',
        nextFocus: existingId
          ? (getReflections().find(r => r.id === existingId)?.nextFocus ?? '')
          : '',
      })
      setExistingId(record.id)
      setSaved(true)
      if (andGoToAI) {
        router.push(`/ai?id=${record.id}`)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">KPT入力</h1>
        <p className="page-sub">
          {existingId ? '編集中 — ' : '今週の振り返りを入力してください — '}
          {weekStartDate} 週
        </p>
      </div>

      <div className="card">
        <div className="form-group">
          <div className="kpt-label kpt-k"><ThumbsUp size={13} aria-hidden />Keep — 続けること</div>
          <textarea
            rows={4}
            placeholder="今週うまくいったこと、続けていきたい習慣や取り組みを書いてください..."
            value={keep}
            onChange={e => setKeep(e.target.value)}
          />
        </div>
        <div className="form-group">
          <div className="kpt-label kpt-p"><AlertCircle size={13} aria-hidden />Problem — 課題</div>
          <textarea
            rows={4}
            placeholder="うまくいかなかったこと、改善が必要な点を書いてください..."
            value={problem}
            onChange={e => setProblem(e.target.value)}
          />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <div className="kpt-label kpt-t"><Rocket size={13} aria-hidden />Try — 試すこと</div>
          <textarea
            rows={4}
            placeholder="来週試したいこと、具体的な改善アクションを書いてください..."
            value={tryText}
            onChange={e => setTryText(e.target.value)}
          />
        </div>
      </div>

      <div className="btn-group">
        <button
          className="btn btn-primary"
          onClick={() => save(false)}
          disabled={saving || !keep || !problem || !tryText}
        >
          <Save size={14} aria-hidden />
          {saving ? '保存中...' : saved ? '保存済み ✓' : '保存する'}
        </button>
        <button
          className="btn"
          onClick={() => save(true)}
          disabled={saving || !keep || !problem || !tryText}
        >
          <Sparkles size={14} aria-hidden />
          保存してAIに清書してもらう ↗
        </button>
      </div>

      <div className="api-hint">
        ℹ️ AI清書はモックで動作します。本番連携は <code>src/lib/mock-ai.ts</code> の各関数を OpenAI に差し替え、<code>.env.local</code> に設定してください。
      </div>
    </div>
  )
}
