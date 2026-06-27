/**
 * gemini-ai.ts — Gemini API 実装（サーバーサイド専用）
 *
 * ⚠️  'use client' コンポーネントから直接 import しないでください。
 *     フロントエンドは fetch('/api/ai/...') でAPI Routeを経由してください。
 *
 * 環境変数:
 *   GEMINI_API_KEY=xxxxxxxx  (.env.local に設定)
 *   ※ NEXT_PUBLIC_ は絶対に使わないこと（ブラウザへの漏洩防止）
 */

import { GoogleGenerativeAI } from '@google/generative-ai'
import { AIPolishResult, AITaskResult, AIWeekSummaryResult, Task } from '@/types'

// ── モデル設定（変更する場合はここだけ修正）────────────────────
const MODEL_NAME = 'gemini-2.5-flash'

// ── Gemini クライアント初期化 ────────────────────────────────────

function getClient(): GoogleGenerativeAI {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error(
      'Gemini APIキーが未設定です。.env.local に GEMINI_API_KEY=... を追加してください。'
    )
  }
  return new GoogleGenerativeAI(apiKey)
}

async function generateText(prompt: string): Promise<string> {
  const client = getClient()
  const model = client.getGenerativeModel({ model: MODEL_NAME })
  const result = await model.generateContent(prompt)
  return result.response.text()
}

/** JSONブロックを安全にパースする（```json ... ``` を除去してからパース） */
function parseJSON<T>(raw: string): T {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim()
  return JSON.parse(cleaned) as T
}

// ── Public API ────────────────────────────────────────────────────

/**
 * KPT振り返りを清書し、フィードバックと来週の意識ポイントを返す
 */
export async function polishReflection(
  keep: string,
  problem: string,
  tryText: string
): Promise<AIPolishResult> {
  const prompt = `
あなたはアジャイルチームのコーチです。
以下のKPT（Keep / Problem / Try）を読み、日本語で整理・清書してください。
トーンは建設的で温かく、責めず、褒めすぎず、行動につなげやすい形にしてください。

【Keep（続けること）】
${keep}

【Problem（課題）】
${problem}

【Try（試すこと）】
${tryText}

以下のJSON形式のみで返してください（コードブロック・説明文は不要）:
{
  "polished": "今週の振り返りまとめ。Keepの良かった点・Problemの構造化・Tryの具体化を含む読みやすい文章（改行は\\nで表現）",
  "feedback": [
    "絵文字付きの建設的フィードバック1（具体的に）",
    "絵文字付きの建設的フィードバック2",
    "絵文字付きの建設的フィードバック3",
    "絵文字付きの建設的フィードバック4"
  ],
  "nextFocus": "来週意識するとよいこと（1〜2文）"
}
`.trim()

  const raw = await generateText(prompt)
  const parsed = parseJSON<AIPolishResult>(raw)
  return {
    polished: parsed.polished ?? '',
    feedback: Array.isArray(parsed.feedback) ? parsed.feedback : [],
    nextFocus: parsed.nextFocus ?? '',
  }
}

/**
 * フィードバック配列のみを返す（polishReflection の feedback 部分）
 */
export async function generateFeedback(
  keep: string,
  problem: string,
  tryText: string
): Promise<string[]> {
  const result = await polishReflection(keep, problem, tryText)
  return result.feedback
}

/**
 * Tryの内容からタスク候補（3〜7件）を生成する
 */
export async function generateTasks(
  tryText: string,
  weekStartDate: string
): Promise<AITaskResult[]> {
  const prompt = `
あなたはプロジェクトマネージャーです。
以下のKPT「Try（試すこと）」から、来週実行すべき具体的なタスクを3〜7件生成してください。
タスクは曖昧にせず、具体的な行動として書いてください。

【Try】
${tryText}

条件:
- 週の開始日: ${weekStartDate}
- dueDate は ${weekStartDate} を基準に1週間以内（YYYY-MM-DD形式）
- priority は high / medium / low のいずれか
- title は25文字以内の簡潔な行動表現
- description は何をどうするか具体的に（50文字程度）

以下のJSON配列形式のみで返してください（コードブロック・説明文は不要）:
[
  {
    "title": "タスク名",
    "description": "具体的な説明",
    "dueDate": "YYYY-MM-DD",
    "priority": "high"
  }
]
`.trim()

  const raw = await generateText(prompt)
  const parsed = parseJSON<AITaskResult[]>(raw)
  return Array.isArray(parsed) ? parsed : []
}

/**
 * タスク達成状況と振り返りをもとに週次サマリーを生成する
 */
export async function generateWeeklySummary(
  tasks: Task[],
  polishedReflection: string
): Promise<AIWeekSummaryResult> {
  const done = tasks.filter(t => t.status === 'done')
  const notDone = tasks.filter(t => t.status !== 'done')

  const taskSummary = tasks
    .map(t => {
      const statusLabel: Record<string, string> = {
        done: '✅ 完了',
        in_progress: '🔄 進行中',
        todo: '⬜ 未着手',
        carried_over: '➡️ 持ち越し',
      }
      return `${statusLabel[t.status] ?? t.status} ${t.title}（進捗 ${t.progress}%）${t.reviewComment ? '：' + t.reviewComment : ''}`
    })
    .join('\n')

  const prompt = `
あなたはアジャイルチームのコーチです。
今週の振り返りとタスク達成状況をもとに、週次サマリーを日本語で生成してください。
トーンは建設的で温かく、責めず、次週への行動につながる形にしてください。

【今週の振り返り】
${polishedReflection || '（振り返りデータなし）'}

【タスク（全${tasks.length}件 / 完了${done.length}件 / 未完了${notDone.length}件）】
${taskSummary || '（タスクデータなし）'}

以下の観点を含む週次サマリーを書いてください:
1. 完了したこと・よかったこと
2. 未完了・持ち越しとその背景
3. 次週への申し送り・アドバイス
4. 全体を通じた一言フィードバック

以下のJSON形式のみで返してください（コードブロック・説明文は不要）:
{
  "summary": "週次サマリー本文（改行は\\nで表現）"
}
`.trim()

  const raw = await generateText(prompt)
  const parsed = parseJSON<AIWeekSummaryResult>(raw)
  return { summary: parsed.summary ?? '' }
}
