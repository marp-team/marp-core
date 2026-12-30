import { Marpit } from '@marp-team/marpit'
import type { Options as MarpitOptions } from '@marp-team/marpit'
import { createDocument } from 'domino'
import MarkdownIt from 'markdown-it'
import { markdown as emojiPlugin } from '../../src/emoji/emoji'
import type { MarpOptions } from '../../src/marp'

describe('Emoji plugin', () => {
  const instance = (opts: MarpitOptions & Pick<MarpOptions, 'emoji'> = {}) =>
    new Marpit(opts).use(emojiPlugin)

  it('converts shortcode to unicode emoji', () => {
    const marpit = instance({ emoji: { shortcode: true } })
    const { html } = marpit.render('# :heart:')
    const doc = createDocument(html)

    expect(doc.querySelector('h1')!.textContent).toBe('\u2764\ufe0f')
  })

  it('converts unicode emoji in code elements to twemoji image', () => {
    const marpit = instance({ emoji: { unicode: 'twemoji' } })

    const inlineDoc = createDocument(marpit.render('`👍`').html)
    expect(
      inlineDoc.querySelectorAll('code img[data-marp-twemoji][alt="👍"]'),
    ).toHaveLength(1)

    const blockDoc = createDocument(marpit.render('    👍').html)
    expect(
      blockDoc.querySelectorAll('pre code img[data-marp-twemoji][alt="👍"]'),
    ).toHaveLength(1)

    const fenceDoc = createDocument(marpit.render('```text\n👍\n```').html)
    expect(
      fenceDoc.querySelectorAll('pre code img[data-marp-twemoji][alt="👍"]'),
    ).toHaveLength(1)
  })

  it('keeps custom code renderers while converting unicode emoji to twemoji image', () => {
    const marpit = instance({
      emoji: { unicode: 'twemoji' },
      markdown: new MarkdownIt().use((md) => {
        const { code_inline, code_block, fence } = md.renderer.rules

        md.renderer.rules.code_inline = (...rest) =>
          `<span data-custom-inline>${code_inline?.(...rest).trim()}</span>`

        md.renderer.rules.code_block = (...rest) =>
          `<div data-custom-block>${code_block?.(...rest).trim()}</div>`

        md.renderer.rules.fence = (...rest) =>
          `<div data-custom-fence>${fence?.(...rest).trim()}</div>`
      }),
    })

    const inlineDoc = createDocument(marpit.render('`👍`').html)
    expect(
      inlineDoc.querySelectorAll(
        'span[data-custom-inline] code img[data-marp-twemoji][alt="👍"]',
      ),
    ).toHaveLength(1)

    const blockDoc = createDocument(marpit.render('    👍').html)
    expect(
      blockDoc.querySelectorAll(
        'div[data-custom-block] pre code img[data-marp-twemoji][alt="👍"]',
      ),
    ).toHaveLength(1)

    const fenceDoc = createDocument(marpit.render('```text\n👍\n```').html)
    expect(
      fenceDoc.querySelectorAll(
        'div[data-custom-fence] pre code.language-text img[data-marp-twemoji][alt="👍"]',
      ),
    ).toHaveLength(1)
  })
})
