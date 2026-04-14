import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { fname, email, message, inboxUrl } = req.body
  if (!fname || !email || !message) return res.status(400).json({ error: 'Missing fields' })

  const inboxButton = inboxUrl
    ? `<div style="margin-top: 24px; text-align: center;">
        <a href="${inboxUrl}" style="display: inline-block; background: #02c874; color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 15px; font-weight: 700; letter-spacing: 0.03em;">View Your Messages</a>
      </div>`
    : ''

  try {
    await resend.emails.send({
      from: 'SidelineSwap Trade-Ins <events@sidelineswap.com>',
      to: email,
      subject: `You're in, ${fname}! Welcome to the SidelineSwap bench`,
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1a1a1a;">
          <div style="background: #253C32; padding: 28px 24px; border-radius: 10px 10px 0 0; text-align: center;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #02c874; margin-right: 6px; vertical-align: middle;"></span>
            <span style="font-size: 16px; font-weight: 800; letter-spacing: 0.05em; color: #fff; vertical-align: middle;">SIDELINESWAP</span>
          </div>
          <div style="background: #fff; border: 1px solid #e8e8e4; border-top: none; border-radius: 0 0 10px 10px; padding: 32px 24px;">
            <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 16px; color: #253C32;">You're in, ${fname}!</h1>
            <p style="font-size: 15px; line-height: 1.65; color: #555; margin: 0 0 20px;">
              You've been accepted as a Trade-In Event Assistant. Here's a message from your coordinator:
            </p>
            <div style="background: #f7f7f5; border-left: 3px solid #02c874; padding: 16px 20px; border-radius: 0 8px 8px 0; margin-bottom: 20px;">
              <p style="font-size: 15px; line-height: 1.65; color: #333; margin: 0; white-space: pre-wrap;">${message}</p>
            </div>
            <div style="background: #e6f9f0; border-radius: 8px; padding: 16px; text-align: center;">
              <span style="font-size: 14px; font-weight: 500; color: #253C32;">You'll receive event details and scheduling info soon. Keep an eye on your inbox!</span>
            </div>
            ${inboxButton}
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
