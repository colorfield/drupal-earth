// Core usage per year, read from https://www.drupal.org/project/usage/drupal
//
// The page is only served to a real browser. Open it, paste this in the developer tools console,
// and save what it copies to the clipboard as data/input/core_usage_table.json.
{
  const table = [...document.querySelector('table').rows].map((row) =>
    [...row.cells].map((cell) => cell.textContent.trim()),
  )
  const [head, ...weeks] = table
  const years = {}
  for (const week of weeks) {
    const year = week[0].slice(-4)
    // Earlier years are complete in core_usage_2012_2020.json, where this table has missing weeks.
    if (Number(year) < 2020) continue
    const total = (years[year] ??= { weeks: 0, sites: {} })
    total.weeks += 1
    head.forEach((title, column) => {
      const major = /^(\d+)\./.exec(title)
      if (!major) return
      const sites = Number(week[column].replace(/,/g, '')) || 0
      total.sites[`${major[1]}.x`] = (total.sites[`${major[1]}.x`] ?? 0) + sites
    })
  }
  const rows = Object.entries(years).map(([year, { weeks: count, sites }]) => ({
    year,
    ...Object.fromEntries(Object.entries(sites).map(([version, sum]) => [version, Math.round(sum / count)])),
  }))
  const json = `[\n${rows.map((row) => `  ${JSON.stringify(row)}`).join(',\n')}\n]\n`
  copy(json)
  console.log(json)
}
