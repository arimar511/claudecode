import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(req: NextRequest) {
  const { email, name } = await req.json()

  try {
    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'noreply@axis.app',
      to: process.env.ADMIN_EMAIL || 'admin@axis.app',
      subject: `Teams demo request from ${name} (${email})`,
      html: `
        <h2>Teams Demo Request</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p>Follow up within 24 hours to schedule a demo call.</p>
      `,
    })
  } catch (err) {
    console.error('Demo request email failed:', err)
  }

  return NextResponse.json({ success: true })
}
