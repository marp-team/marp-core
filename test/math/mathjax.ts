import assert from 'node:assert/strict'
import { createDocument } from 'domino'
import { mathjax } from '../../src/internals/mathjax'
import { Marp } from '../../src/marp'
import { getMathLibrary } from '../../src/math/context'
import mathjaxPlugin from '../../src/plugins/mathjax'

afterEach(() => jest.restoreAllMocks())

describe('MathJax #renderToMarkup', () => {
  const setup = () => {
    const marp = new Marp().use(mathjaxPlugin())
    return getMathLibrary(marp, 'mathjax')!.renderToMarkup!
  }

  it('preserves fractional ex dimensions and scales the SVG with the font size', () => {
    const render = setup()

    // Both dimensions of a period are less than 1ex
    const small = render('.', 16)!
    const large = render('.', 32)!

    expect(small.width).toBeGreaterThan(0)
    expect(small.height).toBeGreaterThan(0)
    expect(large.width).toBeCloseTo(small.width * 2)
    expect(large.height).toBeCloseTo(small.height * 2)
    assert('svg' in large)

    const svg = createDocument(large.svg).querySelector('svg')!
    expect(svg.getAttribute('width')).toBe(String(large.width))
    expect(svg.getAttribute('height')).toBe(String(large.height))
    expect(svg.hasAttribute('style')).toBe(false)
  })

  it('returns null for malformed TeX', () => {
    expect(setup()('\\frac{1}{', 16)).toBeNull()
  })

  it('returns null for an equation tag that requires the full container width', () => {
    expect(setup()('x\\tag{1}', 16)).toBeNull()
  })

  it.each([0, -1, NaN, Infinity])('rejects a font size of %s', (size) => {
    expect(setup()('x', size)).toBeNull()
  })

  it('removes the safe filter even when conversion throws', () => {
    const render = setup()
    const { handler, adaptor } = mathjax()
    const error = new Error('Failed to convert TeX')
    const warn = jest.spyOn(console, 'warn').mockImplementation()
    const convert = jest
      .spyOn(handler.documentClass.prototype, 'convert')
      .mockImplementationOnce(() => {
        throw error
      })

    expect(render('x', 16)).toBeNull()
    expect(warn).toHaveBeenCalledWith(error)

    // Reuse the same document as the Markdown renderer would
    const document = convert.mock.contexts[0]
    const converted = document.convert('\\href{https://example.org}{x}')
    expect(adaptor.outerHTML(converted)).toContain('href="https://example.org"')
  })
})
