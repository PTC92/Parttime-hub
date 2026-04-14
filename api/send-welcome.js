import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { fname, email } = req.body
  if (!fname || !email) return res.status(400).json({ error: 'Missing fields' })

  try {
    await resend.emails.send({
      from: 'SidelineSwap Trade-Ins <events@sidelineswap.com>',
      to: email,
      subject: `Welcome to SidelineSwap, ${fname}!`,
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1a1a1a;">
          <div style="background: #253C32; padding: 28px 24px; border-radius: 10px 10px 0 0; text-align: center;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #02c874; margin-right: 6px; vertical-align: middle;"></span>
            <span style="font-size: 16px; font-weight: 800; letter-spacing: 0.05em; color: #fff; vertical-align: middle;">SIDELINESWAP</span>
          </div>
          <div style="background: #fff; border: 1px solid #e8e8e4; border-top: none; border-radius: 0 0 10px 10px; padding: 32px 24px;">
            <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 12px; color: #253C32;">Hey ${fname}, we got your application!</h1>
            <p style="font-size: 15px; line-height: 1.65; color: #555; margin: 0 0 16px;">
              Thanks for signing up to be a Trade-In Event Assistant with SidelineSwap. Our team is reviewing your info and a regional coordinator will reach out shortly.
            </p>
            <p style="font-size: 15px; line-height: 1.65; color: #555; margin: 0 0 24px;">
              In the meantime, here's what to expect:
            </p>
            <ul style="font-size: 15px; line-height: 1.8; color: #555; padding-left: 20px; margin: 0 0 24px;">
              <li>A coordinator from your region will contact you</li>
              <li>You'll get a link to pick the events you want to work</li>
              <li>We'll send event details and logistics before each event</li>
            </ul>
            <div style="background: #e6f9f0; border-radius: 8px; padding: 16px; text-align: center; margin-bottom: 8px;">
              <span style="font-size: 15px; font-weight: 600; color: #253C32;">$15–$20/hr &middot; Flexible Schedule &middot; Weekends</span>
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
