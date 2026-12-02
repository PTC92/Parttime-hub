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
  'Colorado': '',
  'Southern California (LA, OC)': 'tyler.mort@sidelineswap.com',
  'San Diego': '',
  'Northern California (SF Bay Area)': '',
  'Toronto / Ontario (ON)': 'evan.brooks@sidelineswap.com',
  'Montreal / Quebec (QC)': 'brett.everson@sidelineswap.com',
}

const FALLBACK_EMAIL = 'events@sidelineswap.com'

// Map sub-regions to parent regions (same as regions.js)
const REGIONS = {
  'New England (MA, NH, RI, VT, CT)': ['Suffolk County MA','Middlesex County MA','Norfolk County MA','Essex County MA','Plymouth County MA','Worcester County MA','Bristol County MA','Providence County RI','Hartford County CT','Fairfield County CT (New England)','Rockingham County NH','Hillsborough County NH','Chittenden County VT'],
  'New Jersey (NJ)': ['Hudson County NJ','Bergen County NJ','Essex County NJ','Morris County NJ','Passaic County NJ','Union County NJ','Somerset County NJ','Middlesex County NJ','Richmond County NY (Staten Island)'],
  'Long Island / NY Metro (NY, NJ, CT)': ['Nassau County NY','Suffolk County NY','Westchester County NY','Rockland County NY','Putnam County NY','Fairfield County CT','New Haven County CT'],
  'Baltimore / DMV (MD, DC, VA)': ['Baltimore City MD','Baltimore County MD','Howard County MD','Anne Arundel County MD','Frederick County MD','Montgomery County MD','Prince George\'s County MD','Washington DC','Arlington County VA','Fairfax County VA','Loudoun County VA','Prince William County VA','York County PA','Cumberland County PA'],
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
  for (const parent in REGIONS) {
    if (REGIONS[parent].includes(subRegion)) return parent
  }
  return subRegion
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { toEmail, fromName, message, chatUrl, direction, region } = req.body
  console.log('[notify-reply] received:', { direction, fromName, region, toEmail: toEmail || '(none)' })

  if (!fromName || !message) return res.status(400).json({ error: 'Missing fields' })

  const isFromApplicant = direction === 'applicant_to_coordinator'

  // Resolve recipient email and build deep-link chat URL
  let recipientEmail = toEmail
  let finalChatUrl = chatUrl
  if (isFromApplicant) {
    if (region) {
      const parentRegion = getParentRegion(region)
      recipientEmail = COORDINATOR_EMAILS[parentRegion] || FALLBACK_EMAIL
      console.log('[notify-reply] region:', region, '→ parent:', parentRegion, '→ recipient:', recipientEmail)
      finalChatUrl = `https://sidelineswap-hub.vercel.app/hub?tab=bench&region=${encodeURIComponent(parentRegion)}`
    } else {
      recipientEmail = FALLBACK_EMAIL
      console.log('[notify-reply] no region, using fallback:', FALLBACK_EMAIL)
      finalChatUrl = `https://sidelineswap-hub.vercel.app/hub?tab=bench`
    }
  }
  if (!recipientEmail) {
    console.log('[notify-reply] skipped — no recipient email')
    return res.status(200).json({ skipped: true, reason: 'No recipient email' })
  }

  const subject = isFromApplicant
    ? `New reply from ${fromName}`
    : `New message from SidelineSwap`

  const heading = isFromApplicant
    ? `${fromName} sent you a message`
    : `You have a new message, ${fromName.split(' ')[0]}!`

  const buttonText = isFromApplicant
    ? 'Open Coordinator Hub'
    : 'View Conversation'

  try {
    await resend.emails.send({
      from: 'SidelineSwap Trade-Ins <events@sidelineswap.com>',
      to: recipientEmail,
      subject,
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1a1a1a;">
          <div style="background: #253C32; padding: 28px 24px; border-radius: 10px 10px 0 0; text-align: center;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #02c874; margin-right: 6px; vertical-align: middle;"></span>
            <span style="font-size: 16px; font-weight: 800; letter-spacing: 0.05em; color: #fff; vertical-align: middle;">SIDELINESWAP</span>
          </div>
          <div style="background: #fff; border: 1px solid #e8e8e4; border-top: none; border-radius: 0 0 10px 10px; padding: 32px 24px;">
            <h1 style="font-size: 20px; font-weight: 700; margin: 0 0 16px; color: #253C32;">${heading}</h1>
            <div style="background: #f7f7f5; border-left: 3px solid #02c874; padding: 16px 20px; border-radius: 0 8px 8px 0; margin-bottom: 20px;">
              <p style="font-size: 15px; line-height: 1.65; color: #333; margin: 0; white-space: pre-wrap;">${message}</p>
            </div>
            ${finalChatUrl ? `
            <div style="text-align: center;">
              <a href="${finalChatUrl}" style="display: inline-block; background: #02c874; color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 15px; font-weight: 700; letter-spacing: 0.03em;">${buttonText}</a>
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
