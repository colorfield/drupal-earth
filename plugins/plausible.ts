import type { HtmlTagDescriptor, Plugin } from 'vite'

const SRC = 'https://plausible.colorfield.dev/js/pa-x5mPhbSPHpkfcYdrTiS-a.js'
const INIT =
  'window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};\n  plausible.init()'

/** Privacy-friendly analytics by Plausible. */
export function plausibleTags(): HtmlTagDescriptor[] {
  return [
    { tag: 'script', attrs: { async: true, src: SRC }, injectTo: 'head' },
    { tag: 'script', children: INIT, injectTo: 'head' },
  ]
}

/** Injects the Plausible snippet into index.html, in production builds only. */
export function plausible(): Plugin {
  return {
    name: 'plausible',
    apply: 'build',
    transformIndexHtml: () => plausibleTags(),
  }
}
