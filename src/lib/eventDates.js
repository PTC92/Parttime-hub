// Event dates are stored without a year (e.g. "Fri–Sun, Jan 8–10").
// Pick the year that puts the date closest to today, so in December a
// January event reads as next January rather than last January.
const HALF_YEAR_MS = 182 * 24 * 60 * 60 * 1000

export function yearFor(monthIdx, day, now = new Date()) {
  const y = now.getFullYear()
  const d = new Date(y, monthIdx, day)
  if (d - now > HALF_YEAR_MS) return y - 1
  if (now - d > HALF_YEAR_MS) return y + 1
  return y
}

export function dateFor(monthIdx, day, now = new Date()) {
  return new Date(yearFor(monthIdx, day, now), monthIdx, day)
}
