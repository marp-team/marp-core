import type { RenderOptions } from 'pele'
import { getMathLibrary, markMathUsed } from '../../math/context'
import { marpPlugin } from '../../plugin'
import css from './mermaid.scss?inline'
import { detectType, pele } from '#marp-mermaid'

// Only these diagrams use explicit palette colors for label contrast.
const paletteKeys = new Map([
  ['pie', 'pie'],
  ['gitGraph', 'git'],
  ['timeline', 'cScale'],
  ['treemap', 'cScale'],
])

// Pele does not export its palette. Read the CSS fallbacks from one eight-slice
// pie so label contrast follows the installed version of Pele.
const readPalette = () => {
  const slices = Array.from({ length: 8 }, (_, i) => `"${i}": 1`)
  const colors = Array<string>(slices.length).fill('')
  try {
    const { svg } = pele(['pie', ...slices].join('\n'))
    for (const [, index, color] of svg.matchAll(
      /var\(--pele-series-(\d+),\s*(#[\da-f]+)\)/gi,
    )) {
      colors[Number(index) - 1] = color
    }
  } catch {
    return {}
  }

  // Fall back to Pele's own rendering if the SVG format changes.
  if (!colors.every(Boolean)) return {}

  colors[0] = '#4a61d9' // Keep in sync with mermaid.scss
  const style = colors
    .map((color, i) => `;--pele-series-${i + 1}:${color}`)
    .join('')
  const variables = (key: string) =>
    Object.fromEntries(
      colors.map((color, i) => [key + (key === 'pie' ? i + 1 : i), color]),
    )
  return { style, variables }
}

let palette: ReturnType<typeof readPalette> | undefined

export type MermaidMarpCorePluginOptions = Pick<
  RenderOptions,
  'measurer' | 'links' | 'images' | 'linkSchemes' | 'imageSchemes'
>

export const mermaidMarpCorePlugin = ({
  measurer,
  links,
  images,
  linkSchemes,
  imageSchemes,
}: MermaidMarpCorePluginOptions = {}) => {
  return marpPlugin((md) => {
    const parseInfo = (info: string): [lang: string, attrs: string] => {
      const normalized = md.utils.unescapeAll(info).trim()
      const [lang = ''] = normalized.split(/\s+/, 1)

      return [lang, normalized.slice(lang.length).trim()]
    }

    md.core.ruler.after('block', 'marp_mermaid', ({ tokens }) => {
      for (const token of tokens || []) {
        if (
          token.type === 'fence' &&
          parseInfo(token.info || '')[0] === 'mermaid'
        ) {
          token.type = 'marp_mermaid'
          token.tag = 'svg'
        }
      }
    })

    md.renderer.rules.marp_mermaid = (tokens, idx, options, env, self) => {
      const token = tokens[idx]

      try {
        const type = detectType(token.content)
        const key = type && paletteKeys.get(type)
        const themeVariables =
          key && (palette ??= readPalette()).variables?.(key)
        const renderMath = getMathLibrary(md.marpit)?.renderToMarkup

        let mathUsed = false

        const { svg } = pele(token.content, {
          math:
            renderMath &&
            ((tex, size) => {
              const markup = renderMath(tex, size)
              if (markup) mathUsed = true
              return markup
            }),
          measurer,
          links,
          images,
          linkSchemes,
          imageSchemes,
          autoDirection: false,
          padding: 4,
          responsive: false,
          config: themeVariables ? { themeVariables } : undefined,
        })

        if (mathUsed) markMathUsed(md.marpit)

        // Remove only our default palette so the SVG inherits slide colors.
        const end = svg.indexOf('>')
        const diagram =
          themeVariables && palette?.style
            ? svg.slice(0, end).replace(palette.style, '') + svg.slice(end)
            : svg

        return `<p>${diagram}</p>\n`
      } catch (err) {
        console.warn(err)
        return self.rules.fence!(tokens, idx, options, env, self)
      }
    }

    const marp = md.marpit as any
    const { themeSetPackOptions } = marp

    marp.themeSetPackOptions = function (...args) {
      const base = themeSetPackOptions.apply(this, args)
      base.before = css + '\n' + (base.before || '')
      return base
    }
  })
}

export default mermaidMarpCorePlugin
