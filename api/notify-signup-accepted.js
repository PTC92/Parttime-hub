import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

function header() {
  return `<div style="background: #253C32; padding: 28px 24px; border-radius: 10px 10px 0 0; text-align: center;">
    <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #02c874; margin-right: 6px; vertical-align: middle;"></span>
    <span style="font-size: 16px; font-weight: 800; letter-spacing: 0.05em; color: #fff; vertical-align: middle;">SIDELINESWAP</span>
  </div>`
}

function footer() {
  return `<div style="text-align: center; padding: 20px 0 0; font-size: 12px; color: #999;">&mdash; The SidelineSwap Trade-In Team</div>`
}

function actionButton(url, label) {
  return `<div style="text-align: center; margin-top: 20px;">
    <a href="${url}" style="display: inline-block; background: #02c874; color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 15px; font-weight: 700; letter-spacing: 0.03em;">${label}</a>
  </div>`
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { fname, email, eventName, eventDate, eventLocation, hubUrl } = req.body
  if (!email || !fname || !eventName) return res.status(400).json({ error: 'Missing fields' })

  try {
    await resend.emails.send({
      from: 'SidelineSwap Trade-Ins <events@sidelineswap.com>',
      to: email,
      subject: `You're confirmed for ${eventName}! ✅`,
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1a1a1a;">
          ${header()}
          <div style="background: #fff; border: 1px solid #e8e8e4; border-top: none; border-radius: 0 0 10px 10px; padding: 32px 24px;">
            <div style="display: inline-block; background: #d1fae5; color: #065f46; border: 1px solid #6ee7b7; border-radius: 100px; padding: 4px 14px; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 16px;">✅ Request Approved</div>
            <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 8px; color: #253C32;">You're in, ${fname}!</h1>
            <p style="font-size: 15px; line-height: 1.65; color: #555; margin: 0 0 20px;">
              Your coordinator has approved your request to work <strong>${eventName}</strong>${eventDate ? ` on ${eventDate}` : ''}${eventLocation ? ` at ${eventLocation}` : ''}. We'll follow up with details before the event.
            </p>
            <div style="background: #f7f7f5; border-radius: 8px; padding: 14px 16px; font-size: 13px; color: #555; line-height: 1.6; margin-bottom: 20px;">
              Check your hub for messages from your coordinator and updates on upcoming events.
            </div>
            ${hubUrl ? actionButton(hubUrl, 'Go to My Hub →') : ''}
          </div>
          ${footer()}
        </div>
      `,
    })
    return res.status(200).json({ success: true })
  } catch (err) {
    console.error('notify-signup-accepted Resend error:', err)
    return res.status(500).json({ error: 'Failed to send email' })
  }
}
