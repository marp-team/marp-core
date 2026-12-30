import { Marpit } from '@marp-team/marpit'
import type { Options } from '@marp-team/marpit'
import { createDocument } from 'domino'
import MarkdownIt from 'markdown-it'
import { codeBlockPlugin } from '../../src/auto-scaling/code-block'

jest.mock('../../src/auto-scaling/utils', () => ({
  // Always enable auto-scaling for testing
  isEnabledAutoScaling: jest.fn().mockReturnValue(true),
}))

describe('Auto scaling code block plugin', () => {
  const instance = (opts: Options = {}) =>
    new Marpit({ inlineSVG: true, ...opts }).use(codeBlockPlugin)

  it('renders auto-scaling tag for indented code block', () => {
    const { html } = instance().render('    CODE BLOCK')
    const preElements = createDocument(html).querySelectorAll('pre')
    expect(preElements).toHaveLength(1)

    const pre = preElements[0]
    expect(pre.getAttribute('is')).toBe('marp-pre')
    expect(pre.getAttribute('data-auto-scaling')).toBe('downscale-only')
    expect(pre.textContent).toContain('CODE BLOCK')
  })

  it('renders auto-scaling tag for fenced code block', () => {
    const { html } = instance().render('```ts\nconst foo = "bar"\n```')
    const preElements = createDocument(html).querySelectorAll('pre')
    expect(preElements).toHaveLength(1)

    const pre = preElements[0]
    expect(pre.getAttribute('is')).toBe('marp-pre')
    expect(pre.getAttribute('data-auto-scaling')).toBe('downscale-only')
    expect(pre.textContent).toContain('const foo = "bar"')
  })

  it("does not render auto-scaling tag when Marpit's inline SVG mode is disabled", () => {
    const { html } = instance({ inlineSVG: false }).render('    CODE BLOCK')
    const preElements = createDocument(html).querySelectorAll('pre')
    expect(preElements).toHaveLength(1)

    const pre = preElements[0]
    expect(pre.getAttribute('is')).toBeNull()
    expect(pre.getAttribute('data-auto-scaling')).toBeNull()
  })

  it('renders auto-scaling tag with custom code block renderer', () => {
    const marpit = instance({
      markdown: new MarkdownIt().use((md) => {
        const defaultCodeBlock = md.renderer.rules.code_block!

        md.renderer.rules.code_block = function (tokens, idx, opts, env, self) {
          const html = defaultCodeBlock.call(this, tokens, idx, opts, env, self)
          return html.replace('<pre', '<pre data-custom-renderer').trim()
        }
      }),
    })

    const { html } = marpit.render('    CODE BLOCK')
    const pre = createDocument(html).querySelector('pre')!

    expect(pre.getAttribute('data-custom-renderer')).toBe('')
    expect(pre.getAttribute('is')).toBe('marp-pre')
    expect(pre.getAttribute('data-auto-scaling')).toBe('downscale-only')
  })
})
