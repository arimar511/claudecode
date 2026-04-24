import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { incrementToolUsage } from '@/lib/supabase/queries'

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { toolName, input, output } = await req.json()

  const { error } = await supabase.from('tool_outputs').insert({
    user_id: user.id,
    tool_name: toolName,
    input,
    output,
  })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  await incrementToolUsage(user.id, toolName)

  return NextResponse.json({ success: true })
}
