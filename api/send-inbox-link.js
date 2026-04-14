import { Resend } from 'resend'
import { createClient } from '@supabase/supabase-js'

const resend = new Resend(process.env.RESEND_API_KEY)
const supabase = createClient(
  'https://ucdidknytlzuoaytkimd.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVjZGlka255dGx6dW9heXRraW1kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NjYzNzQsImV4cCI6MjA5MTE0MjM3NH0.mhYD1T9uG2lF9vTISpHkAZE4ajoZPz9Yw1zo8IDobtg'
)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { email } = req.body
  if (!email) return res.status(400).json({ error: 'Missing email' })

  // Look up via RPC (security definer — safe for anon)
  const { data: result } = await supabase.rpc('get_inbox_link_by_email', {
    p_email: email.trim().toLowerCase(),
  })

  if (!result || !result.picker_token) {
    // Don't reveal whether email exists — always show success
    return res.status(200).json({ success: true })
  }

  const inboxUrl = `https://sidelineswap-hub.vercel.app/inbox/${result.picker_token}`

  try {
    await resend.emails.send({
      from: 'SidelineSwap Trade-Ins <events@sidelineswap.com>',
      to: email.trim(),
      subject: 'Your SidelineSwap Inbox Link',
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1a1a1a;">
          <div style="background: #253C32; padding: 28px 24px; border-radius: 10px 10px 0 0; text-align: center;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #02c874; margin-right: 6px; vertical-align: middle;"></span>
            <span style="font-size: 16px; font-weight: 800; letter-spacing: 0.05em; color: #fff; vertical-align: middle;">SIDELINESWAP</span>
          </div>
          <div style="background: #fff; border: 1px solid #e8e8e4; border-top: none; border-radius: 0 0 10px 10px; padding: 32px 24px;">
            <h1 style="font-size: 20px; font-weight: 700; margin: 0 0 16px; color: #253C32;">Here's your inbox link, ${result.fname}!</h1>
            <p style="font-size: 15px; line-height: 1.65; color: #555; margin: 0 0 20px;">
              Click below to view your messages from the SidelineSwap team. Bookmark the link so you can come back anytime.
            </p>
            <div style="text-align: center;">
              <a href="${inboxUrl}" style="display: inline-block; background: #02c874; color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 15px; font-weight: 700; letter-spacing: 0.03em;">Open My Inbox</a>
            </div>
          </div>
          <div style="text-align: center; padding: 20px 0 0; font-size: 12px; color: #999;">
            &mdash; The SidelineSwap Trade-In Team
          </div>
        </div>
      `,
    })

    return res.status(200).json({ success: true })
  } catch (err) {
    console.error('Resend error:', err)
    return res.status(500).json({ error: 'Failed to send email' })
  }
}
