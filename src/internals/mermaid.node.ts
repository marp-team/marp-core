import type { detectType as detect, render } from 'pele'

const loadPele = (): typeof import('pele') =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('pele')

export const detectType: typeof detect = (text) => loadPele().detectType(text)
export const pele: typeof render = (...args) => loadPele().render(...args)
