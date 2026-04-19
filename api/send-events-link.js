import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { fname, lname, email, pickerUrl, eventCount, inboxUrl } = req.body
  if (!fname || !email || !pickerUrl) return res.status(400).json({ error: 'Missing fields' })

  const fullName = lname ? `${fname} ${lname}` : fname
  const eventLine = eventCount === 1
    ? 'We have <strong>1 upcoming event</strong> we think would be a great fit for you.'
    : `We have <strong>${eventCount || 'some'} upcoming events</strong> we think would be a great fit for you.`

  try {
    await resend.emails.send({
      from: 'SidelineSwap Trade-Ins <events@sidelineswap.com>',
      to: email,
      subject: `${fname}, here are our upcoming SidelineSwap Trade-In events`,
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1a1a1a;">
          <div style="background: #253C32; padding: 28px 24px; border-radius: 10px 10px 0 0; text-align: center;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #02c874; margin-right: 6px; vertical-align: middle;"></span>
            <span style="font-size: 16px; font-weight: 800; letter-spacing: 0.05em; color: #fff; vertical-align: middle;">SIDELINESWAP</span>
          </div>
          <div style="background: #fff; border: 1px solid #e8e8e4; border-top: none; border-radius: 0 0 10px 10px; padding: 32px 24px;">
            <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 16px; color: #253C32;">Hey ${fname}!</h1>
            <p style="font-size: 15px; line-height: 1.65; color: #555; margin: 0 0 16px;">
              Thanks so much for applying to work our Trade-In events — we're excited to have you on the team!
            </p>
            <p style="font-size: 15px; line-height: 1.65; color: #555; margin: 0 0 24px;">
              Below is a list of our upcoming events in your area. Please take a look and let us know which one(s) you'll be able to work. Just click the button to view and confirm your availability.
            </p>
            <div style="text-align: center; margin-bottom: 24px;">
              <a href="${pickerUrl}" style="display: inline-block; background: #02c874; color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 15px; font-weight: 700; letter-spacing: 0.03em;">View Events &amp; Sign Up</a>
            </div>
            <div style="background: #f7f7f5; border-radius: 8px; padding: 14px 16px; font-size: 13px; color: #777; line-height: 1.5; margin-bottom: 16px;">
              Once you've selected your events, we'll be in touch with all the details before each one. Any questions? Just reply to this email.
            </div>
            ${inboxUrl ? `<div style="text-align: center;">
              <a href="${inboxUrl}" style="display: inline-block; background: #253C32; color: #fff; text-decoration: none; padding: 11px 24px; border-radius: 8px; font-size: 14px; font-weight: 600;">Go to My Hub →</a>
            </div>` : ''}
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
