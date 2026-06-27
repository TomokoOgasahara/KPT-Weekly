import { NextRequest, NextResponse } from 'next/server'
import { generateTasks } from '@/lib/gemini-ai'

export async function POST(req: NextRequest) {
  try {
    const { tryText, weekStartDate } = await req.json()

    if (!tryText || !weekStartDate) {
      return NextResponse.json(
        { error: 'tryText / weekStartDate は必須です' },
        { status: 400 }
      )
    }

    const tasks = await generateTasks(tryText, weekStartDate)
    return NextResponse.json({ tasks })
  } catch (e) {
    const message = e instanceof Error ? e.message : '不明なエラー'
    console.error('[/api/ai/tasks]', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
