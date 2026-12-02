import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

const COORDINATOR_EMAILS = {
  'New England (MA, NH, RI, VT, CT)': 'owen.harding@sidelineswap.com',
  'New Jersey (NJ)': 'allen.melick@sidelineswap.com',
  'Long Island / NY Metro (NY, NJ, CT)': 'andrew.kiesecker@sidelineswap.com',
  'Baltimore / DMV (MD, DC, VA)': 'chris.craven@sidelineswap.com',
  'Philadelphia + South Jersey': 'sophia.szelag@sidelineswap.com',
  'Pittsburgh (W. PA, E. Ohio)': 'pat@sidelineswap.com',
  'Detroit / Toledo (MI, N. Ohio)': 'justin.cross@sidelineswap.com',
  'Chicago (IL, NW Indiana)': 'boris.panich@sidelineswap.com',
  'Houston / DFW (TX)': 'lily.christiansen@sidelineswap.com',
  'Southern California (LA, OC)': 'tyler.mort@sidelineswap.com',
  'Toronto / Ontario (ON)': 'evan.brooks@sidelineswap.com',
  'Montreal / Quebec (QC)': 'brett.everson@sidelineswap.com',
}

const ADMIN_EMAILS = ['pat@sidelineswap.com', 'parker.swartz@sidelineswap.com', 'brendan@sidelineswap.com']
const FALLBACK_EMAIL = 'events@sidelineswap.com'

const REGIONS = {
  'New England (MA, NH, RI, VT, CT)': ['Suffolk County MA','Middlesex County MA','Norfolk County MA','Essex County MA','Plymouth County MA','Worcester County MA','Bristol County MA','Providence County RI','Hartford County CT','Fairfield County CT (New England)','Rockingham County NH','Hillsborough County NH','Chittenden County VT'],
  'New Jersey (NJ)': ['Hudson County NJ','Bergen County NJ','Essex County NJ','Morris County NJ','Passaic County NJ','Union County NJ','Somerset County NJ','Middlesex County NJ','Richmond County NY (Staten Island)'],
  'Long Island / NY Metro (NY, NJ, CT)': ['Nassau County NY','Suffolk County NY','Westchester County NY','Rockland County NY','Putnam County NY','Fairfield County CT','New Haven County CT'],
  'Baltimore / DMV (MD, DC, VA)': ['Baltimore City MD','Baltimore County MD','Howard County MD','Anne Arundel County MD','Frederick County MD','Montgomery County MD',"Prince George's County MD",'Washington DC','Arlington County VA','Fairfax County VA','Loudoun County VA','Prince William County VA','York County PA','Cumberland County PA'],
  'Philadelphia + South Jersey': ['Philadelphia County PA','Delaware County PA','Chester County PA','Montgomery County PA','Bucks County PA','Camden County NJ','Burlington County NJ','Gloucester County NJ','Mercer County NJ','Monmouth County NJ','New Castle County DE'],
  'Pittsburgh (W. PA, E. Ohio)': ['Allegheny County PA','Westmoreland County PA','Washington County PA','Beaver County PA','Butler County PA','Lawrence County PA','Fayette County PA','Mahoning County OH','Columbiana County OH','Trumbull County OH'],
  'Detroit / Toledo (MI, N. Ohio)': ['Wayne County MI','Oakland County MI','Macomb County MI','Washtenaw County MI','Livingston County MI','Monroe County MI','Kent County MI','Ottawa County MI','Lucas County OH','Wood County OH','Cuyahoga County OH','Summit County OH'],
  'Chicago (IL, NW Indiana)': ['Cook County IL','DuPage County IL','Lake County IL','Kane County IL','Will County IL','McHenry County IL','Kendall County IL','Lake County IN','Porter County IN'],
  'Houston / DFW (TX)': ['Harris County TX','Fort Bend County TX','Montgomery County TX','Galveston County TX','Brazoria County TX','Dallas County TX','Collin County TX','Denton County TX','Tarrant County TX','Rockwall County TX','Williamson County TX','Travis County TX'],
  'Colorado': ['Denver County CO','Jefferson County CO','Arapahoe County CO','Adams County CO','Douglas County CO','Boulder County CO','Larimer County CO','El Paso County CO','Weld County CO','Broomfield County CO'],
  'Southern California (LA, OC)': ['Los Angeles County CA','Orange County CA','San Bernardino County CA','Riverside County CA','Ventura County CA'],
  'San Diego': ['San Diego County CA – North (Encinitas / Carlsbad)','San Diego County CA – Central (San Diego / La Mesa)','San Diego County CA – East (El Cajon / Santee)','San Diego County CA – South (Chula Vista / National City)'],
  'Northern California (SF Bay Area)': ['San Francisco County CA','San Mateo County CA','Santa Clara County CA','Alameda County CA','Contra Costa County CA','Marin County CA'],
  'Toronto / Ontario (ON)': ['City of Toronto ON','Peel Region ON (Mississauga / Brampton)','York Region ON (Markham / Vaughan)','Halton Region ON (Oakville / Burlington)','Durham Region ON (Oshawa / Pickering)','Hamilton-Wentworth ON','Middlesex County ON (London)','Hastings County ON (Belleville)'],
  'Montreal / Quebec (QC)': ['Island of Montreal QC','Laval QC','Longueuil / Rive-Sud QC','Montérégie QC','Gatineau QC','Ottawa ON'],
}

function getParentRegion(subRegion) {
  if (!subRegion) return subRegion
  for (const parent in REGIONS) {
    if (parent === subRegion) return parent
    if (REGIONS[parent].includes(subRegion)) return parent
  }
  return subRegion
}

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

function scheduleTable(schedule) {
  return schedule.map(s =>
    `<tr>
      <td style="padding: 8px 12px; font-weight: 600; color: #253C32; border-bottom: 1px solid #f0f0ec;">${s.day}</td>
      <td style="padding: 8px 12px; color: #555; border-bottom: 1px solid #f0f0ec;">${s.start} – ${s.end}</td>
    </tr>`
  ).join('')
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { personName, personEmail, eventName, eventDate, eventLocation, schedule, eventRegion, pickerToken } = req.body
  if (!personName || !eventName) return res.status(400).json({ error: 'Missing fields' })

  const parentRegion = getParentRegion(eventRegion || '')
  const coordinatorEmail = COORDINATOR_EMAILS[parentRegion] || FALLBACK_EMAIL
  const hubUrl = `https://sidelineswap-hub.vercel.app/hub?tab=events&region=${encodeURIComponent(parentRegion)}`
  const applicantHubUrl = pickerToken ? `https://sidelineswap-hub.vercel.app/home/${pickerToken}` : null
  const rows = schedule ? scheduleTable(schedule) : ''

  const sends = []

  // 1. Email coordinator (+ admins) about the request
  const recipients = [coordinatorEmail]
  for (const admin of ADMIN_EMAILS) {
    if (!recipients.includes(admin)) recipients.push(admin)
  }

  sends.push(resend.emails.send({
    from: 'SidelineSwap Trade-Ins <events@sidelineswap.com>',
    to: recipients,
    subject: `New event request: ${personName} wants to work ${eventName}`,
    html: `
      <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1a1a1a;">
        ${header()}
        <div style="background: #fff; border: 1px solid #e8e8e4; border-top: none; border-radius: 0 0 10px 10px; padding: 32px 24px;">
          <div style="display: inline-block; background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; border-radius: 100px; padding: 4px 14px; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 16px;">⏳ Sign-Up Request</div>
          <h1 style="font-size: 20px; font-weight: 700; margin: 0 0 6px; color: #253C32;">${personName} wants to work ${eventName}</h1>
          <p style="font-size: 14px; color: #777; margin: 0 0 20px;">${eventDate}${eventLocation ? ' &middot; ' + eventLocation : ''}</p>

          <div style="background: #f7f7f5; border-radius: 8px; padding: 16px 20px; margin-bottom: 16px;">
            <p style="font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #999; margin: 0 0 4px;">Contractor</p>
            <p style="font-size: 16px; font-weight: 600; color: #253C32; margin: 0;">${personName}</p>
            ${personEmail ? `<p style="font-size: 13px; color: #777; margin: 4px 0 0;">${personEmail}</p>` : ''}
          </div>

          ${rows ? `
          <p style="font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #999; margin: 0 0 8px;">Their availability</p>
          <table style="width: 100%; border-collapse: collapse; border: 1px solid #e8e8e4; border-radius: 8px; overflow: hidden; margin-bottom: 16px;">
            ${rows}
          </table>` : ''}

          <div style="background: #fef3c7; border: 1px solid #fcd34d; border-radius: 8px; padding: 14px 16px; font-size: 13px; color: #92400e; line-height: 1.6; margin-bottom: 16px;">
            <strong>Action needed:</strong> Review this request in the Events tab and accept or decline. If this event isn't the right fit, let them know about other open events in their region.
          </div>

          ${actionButton(hubUrl, 'Review Request in Hub →')}
        </div>
        ${footer()}
      </div>
    `,
  }))

  // 2. Confirmation email to applicant
  if (personEmail) {
    const fname = personName.split(' ')[0]
    sends.push(resend.emails.send({
      from: 'SidelineSwap Trade-Ins <events@sidelineswap.com>',
      to: personEmail,
      subject: `Request received — ${eventName}`,
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1a1a1a;">
          ${header()}
          <div style="background: #fff; border: 1px solid #e8e8e4; border-top: none; border-radius: 0 0 10px 10px; padding: 32px 24px;">
            <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 8px; color: #253C32;">Got it, ${fname}! 📋</h1>
            <p style="font-size: 15px; line-height: 1.65; color: #555; margin: 0 0 20px;">
              Your request to work <strong>${eventName}</strong> on ${eventDate} has been sent to your coordinator. They'll review it and get back to you shortly.
            </p>
            <div style="background: #f7f7f5; border-radius: 8px; padding: 14px 16px; font-size: 13px; color: #555; line-height: 1.6; margin-bottom: 20px;">
              In the meantime, you can check your messages and view other upcoming events in your personal hub.
            </div>
            ${applicantHubUrl ? actionButton(applicantHubUrl, 'Go to My Hub →') : ''}
          </div>
          ${footer()}
        </div>
      `,
    }))
  }

  try {
    await Promise.all(sends)
    return res.status(200).json({ success: true })
  } catch (err) {
    console.error('notify-signup-request Resend error:', err)
    return res.status(500).json({ error: 'Failed to send email' })
  }
}
