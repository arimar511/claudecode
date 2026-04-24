import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { email, workspaceId } = await req.json()

  // Verify the user is an admin of this workspace
  const { data: member } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .single()

  if (!member || member.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Get workspace details
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('name')
    .eq('id', workspaceId)
    .single()

  // Create invite record
  const { data: invite, error } = await supabase
    .from('workspace_invites')
    .insert({
      workspace_id: workspaceId,
      email,
      invited_by: user.id,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const inviteUrl = `${appUrl}/join?token=${invite.token}`

  try {
    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'noreply@axis.app',
      to: email,
      subject: `You're invited to join ${workspace?.name || 'Axis'} on Axis`,
      html: `
        <div style="font-family: Inter, system-ui, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <h1 style="color: #1e293b; font-size: 24px; font-weight: 700; margin-bottom: 8px;">
            You're invited to Axis
          </h1>
          <p style="color: #64748b; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
            You've been invited to join the <strong>${workspace?.name || 'team'}</strong> workspace on Axis — your AI productivity command center.
          </p>
          <a
            href="${inviteUrl}"
            style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px;"
          >
            Accept invitation →
          </a>
          <p style="color: #94a3b8; font-size: 13px; margin-top: 24px;">
            This invite expires in 7 days. If you didn't expect this, you can ignore it.
          </p>
        </div>
      `,
    })
  } catch (emailErr) {
    console.error('Email send failed:', emailErr)
    // Don't fail the invite if email fails
  }

  return NextResponse.json({ success: true })
}
