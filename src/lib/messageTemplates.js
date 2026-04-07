export function acceptMessage(firstName) {
  return `Hi ${firstName}, excited to have you on the bench! We'll be in touch when we have an event in your area that fits your availability. Stay tuned. \u2014 The SidelineSwap Trade-In Team`
}

export function assignMessage(firstName, eventName, eventDate, eventTime) {
  const arrive = arriveTime(eventTime)
  return `Hi ${firstName}, we'd love to have you work the ${eventName} on ${eventDate}! Please arrive by ${arrive}. Dress code is athletic/professional \u2014 golf polo and slacks or khakis. Looking forward to seeing you there! \u2014 The SidelineSwap Trade-In Team`
}

function arriveTime(timeStr) {
  const parts = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i)
  if (!parts) return timeStr
  let h = parseInt(parts[1])
  let mn = parseInt(parts[2])
  const ampm = parts[3]
  mn -= 15
  if (mn < 0) {
    mn += 60
    h -= 1
    if (h === 0) h = 12
  }
  return `${h}:${mn < 10 ? '0' : ''}${mn} ${ampm}`
}
