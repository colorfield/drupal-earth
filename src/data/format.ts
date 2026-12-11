const number = new Intl.NumberFormat('en-US')
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** 5807 -> "5,807". */
export const formatNumber = (n: number) => number.format(n)

/** 1 -> "1 contributor", 1024 -> "1,024 contributors". */
export const contributorCount = (n: number) => `${formatNumber(n)} ${n === 1 ? 'contributor' : 'contributors'}`

/** One decimal, or two under 0.1: 1 contributor for 42 million people is 0.02, not 0.0. */
export const formatRatio = (n: number) => n.toFixed(n < 0.095 ? 2 : 1)

/** "2020-05-01" -> "1 May 2020". */
export const formatDate = (iso: string) => date.format(new Date(iso))

/** "2020-05-01" -> "2020.05". */
export const snapshotLabel = (iso: string) => iso.slice(0, 7).replace('-', '.')
