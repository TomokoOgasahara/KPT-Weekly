import { NextRequest, NextResponse } from 'next/server'
import { generateWeeklySummary } from '@/lib/gemini-ai'

export async function POST(req: NextRequest) {
  try {
    const { tasks, polishedReflection } = await req.json()

    if (!tasks || !Array.isArray(tasks)) {
      return NextResponse.json(
        { error: 'tasks（配列）は必須です' },
        { status: 400 }
      )
    }

    const result = await generateWeeklySummary(tasks, polishedReflection ?? '')
    return NextResponse.json(result)
  } catch (e) {
    const message = e instanceof Error ? e.message : '不明なエラー'
    console.error('[/api/ai/summary]', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
