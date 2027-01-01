import { getMathLibrary, registerMathLibrary } from '../../math/context'
import type { MathLibraryObject } from '../../math/context'
import { marpPlugin } from '../../plugin'
import mathJaxScss from './mathjax.scss?inline'
import { loadSafe, mathjax } from '#marp-mathjax'

type MathJax = ReturnType<typeof mathjax>
type MathJaxDocument = ReturnType<MathJax['handler']['create']>

interface MathJaxContext {
  css?: string
  document?: MathJaxDocument
}

export const mathJaxMarpCorePlugin = () => {
  return marpPlugin((md) => {
    const { marpit: marp } = md

    const fallback = (tokens, idx) => {
      const { content, markup } = tokens[idx]
      return md.utils.escapeHtml(`${markup}${content}${markup}`)
    }

    const getContext = () => {
      const lib = getMathLibrary(
        marp,
        'mathjax',
      ) as MathLibraryObject<MathJaxContext>
      const { adaptor, fontExtensions, handler, packages, SVG, TeX } = mathjax()

      let { css, document } = lib.context

      if (!document) {
        const tex = new TeX({ packages })
        const svg = new SVG({ fontCache: 'none' })

        for (const fontExt of fontExtensions) svg.addExtension(fontExt)

        document = handler.create('', { InputJax: tex, OutputJax: svg })
        css = adaptor.textContent(svg.styleSheet(document) as any)

        lib.context.document = document
        lib.context.css = css
      }

      return { adaptor, css: css!, document }
    }

    registerMathLibrary(marp, 'mathjax', {
      inlineRenderer: () => (tokens, idx) => {
        const { adaptor, document } = getContext()
        const { content } = tokens[idx]

        try {
          return adaptor.outerHTML(
            document.convert(content, { display: false }),
          )
        } catch (e) {
          console.warn(e)
          return fallback(tokens, idx)
        }
      },
      blockRenderer: () => (tokens, idx) => {
        const { adaptor, document } = getContext()
        const { content } = tokens[idx]

        try {
          const converted = document.convert(content, { display: true })
          const svg: any = adaptor.firstChild(converted)
          const svgHeight = adaptor.getAttribute(svg, 'height')

          adaptor.setStyle(converted, 'margin', '0')
          adaptor.setStyle(svg, 'display', 'block')
          adaptor.setStyle(svg, 'width', '100%')
          adaptor.setStyle(svg, 'height', 'auto')
          adaptor.setStyle(svg, 'max-height', svgHeight)

          return `<p>${adaptor.outerHTML(converted)}</p>`
        } catch (e) {
          console.warn(e)
          return `<p>${fallback(tokens, idx)}</p>`
        }
      },
      renderToMarkup: (tex, fontSize) => {
        const { adaptor, document } = getContext()

        try {
          const converted = convertSafe(document, tex)
          const svg = adaptor.getElement('svg', converted)

          // Error check
          if (!svg || adaptor.getElement('[data-mml-node="merror"]', svg))
            return null

          // MathJax assumes 1ex = 0.5em
          const pixels = (attr: string) => {
            const value = adaptor.getAttribute(svg, attr)
            if (!value?.endsWith('ex')) return NaN
            return (Number.parseFloat(value.slice(0, -2)) * fontSize) / 2
          }

          // https://pele.run/api#svg
          const width = pixels('width')
          const height = pixels('height')
          if (!Number.isFinite(width) || !Number.isFinite(height)) return null
          if (width <= 0 || height <= 0) return null

          adaptor.setAttribute(svg, 'width', width)
          adaptor.setAttribute(svg, 'height', height)
          adaptor.removeAttribute(svg, 'style')

          return { svg: adaptor.outerHTML(svg), width, height }
        } catch (e) {
          console.warn(e)
          return null
        }
      },
      css: () => getContext().css + '\n' + mathJaxScss,
      initializeContext: (): MathJaxContext => ({}),
    })
  })
}

function convertSafe(document: MathJaxDocument, tex: string) {
  const Safe = loadSafe()
  const safe = new Safe(document, {
    ...Safe.OPTIONS,
    allow: { ...Safe.OPTIONS.allow, URLs: 'none' },
  })

  // Match ui/safe's TeX post-filter and priority only for this conversion
  const { postFilters } = document.inputJax[0]
  const sanitize = ({ math, data }: any) => {
    math.root = data.root
    safe.sanitize(math, document)
  }
  postFilters.add(sanitize, -5.5)

  try {
    return document.convert(tex, { display: true })
  } finally {
    postFilters.remove(sanitize)
  }
}

export default mathJaxMarpCorePlugin
