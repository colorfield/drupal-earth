const number = new Intl.NumberFormat('en-US')
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** 5807 -> "5,807". */
export const formatNumber = (n: number) => number.format(n)

/** "2020-05-01" -> "1 May 2020". */
export const formatDate = (iso: string) => date.format(new Date(iso))

/** "2020-05-01" -> "2020.05". */
export const snapshotLabel = (iso: string) => iso.slice(0, 7).replace('-', '.')
