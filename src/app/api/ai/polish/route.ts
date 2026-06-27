import { NextRequest, NextResponse } from 'next/server'
import { polishReflection } from '@/lib/gemini-ai'

export async function POST(req: NextRequest) {
  try {
    const { keep, problem, tryText } = await req.json()

    if (!keep || !problem || !tryText) {
      return NextResponse.json(
        { error: 'keep / problem / tryText は必須です' },
        { status: 400 }
      )
    }

    const result = await polishReflection(keep, problem, tryText)
    return NextResponse.json(result)
  } catch (e) {
    const message = e instanceof Error ? e.message : '不明なエラー'
    console.error('[/api/ai/polish]', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
