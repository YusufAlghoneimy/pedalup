// "17 Dec 2026": the date printed on a ticket stub and on the stamp
export function ticketDate(date = new Date()) {
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
