import { Marpit } from '@marp-team/marpit'
import { createDocument } from 'domino'
import highlightjs from 'highlight.js'
import postcss, { Rule } from 'postcss'
import { elements } from '../src/custom-elements/definitions'
import { EmojiOptions } from '../src/emoji/emoji'
import { Marp, MarpOptions } from '../src/marp'
import browserScript from '../src/script/browser-script'

jest.mock('../src/observer')
jest.mock('../src/math/katex.scss')

afterEach(() => jest.restoreAllMocks())

describe('Marp', () => {
  const marp = (opts?: MarpOptions): Marp => new Marp(opts)

  it('extends Marpit', () => expect(marp()).toBeInstanceOf(Marpit))

  describe('markdown option', () => {
    it('renders breaks as <br> element', () => {
      const doc = createDocument(marp().markdown.render('hard\nbreak'))
      expect(doc.querySelectorAll('br')).toHaveLength(1)
    })

    it('has enabled table syntax', () => {
      const doc = createDocument(marp().markdown.render('|a|b|\n|-|-|\n|c|d|'))
      expect(doc.querySelectorAll('table > thead > tr > th')).toHaveLength(2)
      expect(doc.querySelectorAll('table > tbody > tr > td')).toHaveLength(2)
    })

    it('converts URL to hyperlink', () => {
      const address = 'https://www.google.com/'
      const doc = createDocument(marp().markdown.render(address))
      expect(doc.querySelector(`a[href="${address}"]`)!.textContent).toBe(
        address,
      )
    })

    it('has enabled strikethrough syntax', () => {
      const doc = createDocument(marp().markdown.render('~~strikethrough~~'))
      expect(doc.querySelectorAll('s')).toHaveLength(1)
    })

    it('can enable typographer option by markdown option', () => {
      const docOriginal = createDocument(marp().markdown.render('"(c)"'))
      expect(docOriginal.querySelector('p')!.textContent).toBe('"(c)"')

      const doc = createDocument(
        marp({ markdown: { typographer: true } }).markdown.render('"(c)"'),
      )
      expect(doc.querySelector('p')!.textContent).toBe('“©”')
    })
  })

  describe('Marpit options', () => {
    describe('cssContainerQuery option', () => {
      it('is enabled by default', () => {
        const { css } = marp().render('')
        expect(css).toContain('container-type:size')
      })

      it('can disable by setting cssContainerQuery constructor option as false', () => {
        const { css } = marp({ cssContainerQuery: false }).render('')
        expect(css).not.toContain('container-type')
      })

      it('can assign container name by setting cssContainerQuery constructor option as string or the array of strings', () => {
        const single = marp({ cssContainerQuery: 'name' }).render('')
        expect(single.css).toContain('container-type:size')
        expect(single.css).toContain('container-name:name')

        const multi = marp({ cssContainerQuery: ['name1', 'name2'] }).render('')
        expect(multi.css).toContain('container-type:size')
        expect(multi.css).toContain('container-name:name1 name2')
      })
    })
  })

  describe('emoji option', () => {
    describe('shortcode option', () => {
      it('converts emoji shorthand to twemoji image by default', () => {
        const { html, css } = marp().render('# :heart:')
        const doc = createDocument(html)

        expect(
          doc.querySelectorAll('h1 > img[data-marp-twemoji][alt="❤️"]'),
        ).toHaveLength(1)
        expect(css).toContain('img[data-marp-twemoji]')
      })

      describe('with true', () => {
        const emoji: EmojiOptions = { shortcode: true }

        it('converts emoji shorthand to unicode emoji', () => {
          const { render } = marp({ emoji })

          const docHeart = createDocument(render('# :heart:').html)
          expect(docHeart.querySelector('h1')!.innerHTML).toBe('\u2764\ufe0f')

          const docSmiling = createDocument(
            render('# :smiling_face_with_three_hearts:').html,
          )
          expect(docSmiling.querySelector('h1')!.innerHTML).toBe('\u{1f970}')
        })
      })

      describe('with false', () => {
        const emoji: EmojiOptions = { shortcode: false }

        it('does not convert emoji shorthand', () => {
          const doc = createDocument(marp({ emoji }).render('# :heart:').html)
          expect(doc.querySelector('h1')!.innerHTML).toBe(':heart:')
        })
      })
    })

    describe('unicode option', () => {
      describe('with twemoji (by default)', () => {
        const instance = marp()

        it('converts unicode emoji to twemoji image', () => {
          const { html, css } = instance.render('# 👍')
          const doc = createDocument(html)

          expect(
            doc.querySelectorAll('h1 > img[data-marp-twemoji][alt="👍"]'),
          ).toHaveLength(1)
          expect(css).toContain('img[data-marp-twemoji]')

          // Inline code
          const docInline = createDocument(instance.render('`👍`').html)
          expect(
            docInline.querySelectorAll('code > img[data-marp-twemoji]'),
          ).toHaveLength(1)

          // Code block
          const docBlock = createDocument(instance.render('```\n👍\n```').html)
          expect(
            docBlock.querySelectorAll('pre > code img[data-marp-twemoji]'),
          ).toHaveLength(1)

          // Fence
          const docFence = createDocument(instance.render('\t👍👍👍').html)
          expect(
            docFence.querySelectorAll('pre > code img[data-marp-twemoji]'),
          ).toHaveLength(3)
        })

        it('does not convert unicode emoji in HTML attribute', () => {
          const { html } = instance.render('```<😃>\n```')
          expect(html).toContain('<code class="language-&lt;😃&gt;">')
        })

        it('follows variation sequence', () => {
          const docText = createDocument(instance.render('# ➡\u{fe0e}').html)
          expect(
            docText.querySelectorAll('h1 > img[data-marp-twemoji]'),
          ).toHaveLength(0)

          const docEmoji = createDocument(instance.render('# ➡\u{fe0f}').html)
          expect(
            docEmoji.querySelectorAll('h1 > img[data-marp-twemoji]'),
          ).toHaveLength(1)
        })
      })

      describe('with false', () => {
        const emoji: EmojiOptions = { unicode: false }
        const instance = marp({ emoji, slug: false })

        it("does not inject Marp's unicode emoji renderer", () =>
          expect(
            instance.markdown.renderer.rules.marp_unicode_emoji,
          ).toBeFalsy())

        it('does not convert unicode emoji', () =>
          expect(instance.render('# 👍').html).toContain('<h1>👍</h1>'))
      })

      describe('with true', () => {
        const emoji: EmojiOptions = { unicode: true }
        const instance = marp({ emoji, slug: false })

        it("injects Marp's unicode emoji renderer", () =>
          expect(
            instance.markdown.renderer.rules.marp_unicode_emoji,
          ).toBeTruthy())

        it('does not convert unicode emoji', () =>
          expect(instance.render('# 👍').html).toContain('<h1>👍</h1>'))
      })
    })

    describe('twemoji option', () => {
      const instance = (twemoji: EmojiOptions['twemoji'] = {}) =>
        new Marp({ emoji: { twemoji } })

      const emojiSrc = (emoji: string, marp = instance()) => {
        const doc = createDocument(marp.render(`# ${emoji}`).html)
        return doc.querySelector('h1 > img')!.getAttribute('src')
      }

      it('uses SVG via jsDelivr CDN by default', () => {
        expect(emojiSrc(':ok_hand:')).toMatchInlineSnapshot(
          `"https://cdn.jsdelivr.net/gh/jdecked/twemoji@17.0.3/assets/svg/1f44c.svg"`,
        )
      })

      describe('base option', () => {
        it('uses specified base', () =>
          expect(
            emojiSrc(':+1:', instance({ base: '/assets/twemoji/' })),
          ).toMatchInlineSnapshot(`"/assets/twemoji/svg/1f44d.svg"`))

        it("uses Twemoji's default CDN if the base option was undefined", () =>
          expect(
            emojiSrc(':+1:', instance({ base: undefined })),
          ).toMatchInlineSnapshot(
            `"https://cdn.jsdelivr.net/gh/jdecked/twemoji@17.0.3/assets/svg/1f44d.svg"`,
          ))
      })

      describe('ext option', () => {
        it('uses PNG emoji by setting png', () =>
          expect(
            emojiSrc(':+1:', instance({ ext: 'png' })),
          ).toMatchInlineSnapshot(
            `"https://cdn.jsdelivr.net/gh/jdecked/twemoji@17.0.3/assets/72x72/1f44d.png"`,
          ))
      })
    })
  })

  describe('html option', () => {
    describe('with default option', () => {
      it('allows known HTML tags by default', () => {
        const docB = createDocument(marp().render('<b>abc</b>').html)
        expect(docB.querySelectorAll('b')).toHaveLength(1)

        const docSpan = createDocument(marp().render('<span>abc</span>').html)
        expect(docSpan.querySelectorAll('span')).toHaveLength(1)

        const docDiv = createDocument(
          marp().render('<div class="test">abc</div>').html,
        )
        expect(docDiv.querySelectorAll('div.test')).toHaveLength(1)

        const docBr = createDocument(marp().render('allow<br>break').html)
        expect(docBr.querySelectorAll('br')).toHaveLength(1)

        const docAHref = createDocument(
          marp().render('<a href="https://example.com/">link</a>').html,
        )
        expect(
          docAHref.querySelectorAll('a[href="https://example.com/"]'),
        ).toHaveLength(1)

        const docImg = createDocument(
          marp().render(
            '<img src="https://example.com/hello.jpg" alt="Hello" />',
          ).html,
        )
        expect(
          docImg.querySelectorAll(
            'img[src="https://example.com/hello.jpg"][alt="Hello"]',
          ),
        ).toHaveLength(1)

        const docImgLocal = createDocument(
          marp().render('<img src="./hello.jpg" alt="Hello" />').html,
        )
        expect(
          docImgLocal.querySelectorAll('img[src="./hello.jpg"][alt="Hello"]'),
        ).toHaveLength(1)

        const docImgAbsolute = createDocument(
          marp().render('<img src="/hello.jpg" alt="Hello" />').html,
        )
        expect(
          docImgAbsolute.querySelectorAll('img[src="/hello.jpg"][alt="Hello"]'),
        ).toHaveLength(1)

        const docImgSameSchema = createDocument(
          marp().render('<img src="//example.com/hello.jpg" alt="Hello" />')
            .html,
        )
        expect(
          docImgSameSchema.querySelectorAll(
            'img[src="//example.com/hello.jpg"][alt="Hello"]',
          ),
        ).toHaveLength(1)

        const docImgData = createDocument(
          marp().render(
            `<img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E" alt="Hello" />`,
          ).html,
        )
        expect(
          docImgData.querySelectorAll(
            'img[src^="data:image/svg+xml"][alt="Hello"]',
          ),
        ).toHaveLength(1)

        const docImgSrcSet = createDocument(
          marp().render(
            '<img src="hello.jpg" alt="Hello" srcset="hello@2x.jpg 2x, data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7 3x" />',
          ).html,
        )
        expect(
          docImgSrcSet.querySelectorAll(
            'img[src="hello.jpg"][srcset="hello@2x.jpg 2x, data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7 3x"]',
          ),
        ).toHaveLength(1)

        const docPDir = createDocument(
          marp().render('<p dir="ltr">ltr</p>').html,
        )
        expect(docPDir.querySelectorAll('p[dir="ltr"]')).toHaveLength(1)

        const docPDirNormalize = createDocument(
          marp().render('<p dir="LTR">ltr</p>').html,
        )
        expect(docPDirNormalize.querySelectorAll('p[dir="ltr"]')).toHaveLength(
          1,
        )
      })

      it('does not allow some insecure and invalid elements/attributes', () => {
        // Insecure elements
        expect(
          createDocument(
            marp({ script: false }).render('<script>alert(1)</script>').html,
          ).querySelectorAll('script'),
        ).toHaveLength(0)
        expect(
          createDocument(marp().render('<input />').html).querySelectorAll(
            'input',
          ),
        ).toHaveLength(0)
        expect(
          createDocument(marp().render('<button />').html).querySelectorAll(
            'button',
          ),
        ).toHaveLength(0)

        // Insecure attributes
        const docOnclick = createDocument(
          marp().render('<a href="#" onclick="alert(1)">test</a>').html,
        )
        expect(docOnclick.querySelectorAll('a')).toHaveLength(1)
        expect(docOnclick.querySelectorAll('a[onclick]')).toHaveLength(0)

        const docJavascriptSchema = createDocument(
          marp().render('<a href="javascript:alert(1)">test</a>').html,
        )
        expect(docJavascriptSchema.querySelectorAll('a[href]')).toHaveLength(1)
        expect(
          docJavascriptSchema.querySelectorAll('a[href^="javascript:"]'),
        ).toHaveLength(0)

        const docDataSchema = createDocument(
          marp().render(
            "<a href='data:text/html,<script>alert(1)</script>'>test</a>",
          ).html,
        )
        expect(docDataSchema.querySelectorAll('a[href]')).toHaveLength(1)
        expect(
          docDataSchema.querySelectorAll('a[href^="data:text/html"]'),
        ).toHaveLength(0)

        // Invalid schema
        const docFtpSchema = createDocument(
          marp().render('<a href="ftp://example.com">test</a>').html,
        )
        expect(docFtpSchema.querySelectorAll('a[href]')).toHaveLength(1)
        expect(docFtpSchema.querySelectorAll('a[href^="ftp:"]')).toHaveLength(0)

        const docMailtoSchema = createDocument(
          marp().render("<a href='mailto:test@example.com'>mail</a>").html,
        )
        expect(docMailtoSchema.querySelectorAll('a[href]')).toHaveLength(1)
        expect(
          docMailtoSchema.querySelectorAll('a[href^="mailto:"]'),
        ).toHaveLength(0)

        const docImgSrcSet = createDocument(
          marp().render(
            '<img src="hello.jpg" alt="Hello" srcset="hello@2x.jpg 2x, unknown:unknown.jpg 2x" />',
          ).html,
        )
        expect(
          docImgSrcSet.querySelectorAll('img[src="hello.jpg"]'),
        ).toHaveLength(1)
        expect(
          docImgSrcSet.querySelectorAll(
            'img[src="hello.jpg"][srcset*="unknown"]',
          ),
        ).toHaveLength(0)

        // Invalid attributes
        const docPDirUnknown = createDocument(
          marp().render('<p dir="unknown">unknown</p>').html,
        )
        expect(docPDirUnknown.querySelectorAll('p[dir]')).toHaveLength(1)
        expect(
          docPDirUnknown.querySelectorAll('p[dir="unknown"]'),
        ).toHaveLength(0)
      })

      it('renders void element with normalized', () => {
        expect(marp().render('<br>').html).toContain('<br />')
        expect(marp().render('<br  >').html).toContain('<br />')
        expect(marp().render('<br/>').html).toContain('<br />')
        expect(marp().render('<br />').html).toContain('<br />')
        expect(marp().render('<br class="sanitize">').html).toContain(
          '<br class="sanitize" />',
        )
        expect(marp().render("<br class='sanitize'>").html).toContain(
          '<br class="sanitize" />',
        )
        expect(marp().render(`<br class='"sanitize"'>`).html).toContain(
          '<br class="&quot;sanitize&quot;" />',
        )
        expect(marp().render('<br></br>').html).toContain('<br /><br />')
        expect(marp().render('<BR >').html).toContain('<br />')
      })

      it('does not sanitize header and footer', () => {
        // https://github.com/yhatt/marp/issues/243
        const markdown = '<!--\nheader: "**header**"\nfooter: "*footer*"\n-->'
        const doc = createDocument(marp().render(markdown).html)

        expect(doc.querySelectorAll('header > strong')).toHaveLength(1)
        expect(doc.querySelectorAll('footer > em')).toHaveLength(1)
      })

      it('sanitizes CDATA section', () => {
        // HTML Living Standard denies using CDATA in HTML context so must be sanitized
        const cdata = `
<![CDATA[
  <p>XSS</p>
  <script>alert('XSS')</script>
]]>
`.trim()
        const { html } = marp().render(cdata)
        expect(html).not.toContain(cdata)
      })
    })

    describe('with true', () => {
      const m = marp({ html: true })

      it('allows any HTML tag', () => {
        const { html } = m.render('<b data-custom="test">abc</b>')
        expect(
          createDocument(html).querySelectorAll('b[data-custom="test"]'),
        ).toHaveLength(1)
      })

      it('renders void element with normalized', () => {
        expect(m.render('<br>').html).toContain('<br />')
        expect(m.render('<br  >').html).toContain('<br />')
        expect(m.render('<br/>').html).toContain('<br />')
        expect(m.render('<br />').html).toContain('<br />')
        expect(m.render('<br></br>').html).toContain('<br /><br />')
        expect(m.render('<BR >').html).toContain('<br />')

        // Pass through quotes for attributes
        expect(m.render("<br  class='normalize'>").html).toContain(
          "<br class='normalize' />",
        )
      })

      it('does not escape JavaScript special character within valid <script> HTML block', () => {
        const { html: $script, comments: comments$script } = m.render(
          "<script><!--\nconst script = '<b>test</b>'\n--></script>",
        )
        expect($script).toContain("const script = '<b>test</b>'")
        expect(comments$script[0]).toHaveLength(0)

        // Complex comment
        const complexComment = `
<!--
function complex(a,b)
{

  if (a < b && a < 0) then {
    return 1;

  } else {

    return 0;
  }
}

// ex
>
`.trim()
        const { html: $complex } = m.render(
          `<script>${complexComment}</script>`,
        )
        expect($complex).toContain(complexComment)

        // Case-insensitive tag names, attributes, and script without comment
        const attrsAndScriptWithoutComment = `
<SCRIPT
  type="text/javascript"
  data-script="true">
    console.log(2 > 1 && 1 < 2)
</Script>
`.trim()
        const { html: $attrAndScript } = m.render(attrsAndScriptWithoutComment)
        expect($attrAndScript).toContain(
          '<script type="text/javascript" data-script="true">',
        )
        expect($attrAndScript).toContain('console.log(2 > 1 && 1 < 2)')
      })

      it('does escape JavaScript special character if <script> HTML block has trailing contents', () => {
        // ref: https://spec.commonmark.org/0.31.2/#example-178
        const withTrailingContents = `
<script>
  console.log(2 > 1);
</script> trailing <a href="https://example.com">link</a>
`.trim()
        const { html } = m.render(withTrailingContents)

        expect(html).toContain('console.log(2 &gt; 1);')
        expect(html).toContain(
          '</script> trailing <a href="https://example.com">link</a>',
        )
      })
    })

    describe('with false', () => {
      it('sanitizes tags', () => {
        const { html } = marp({ html: false }).render('sanitize<br>break')
        expect(createDocument(html).querySelectorAll('br')).toHaveLength(0)
      })
    })

    describe('with allowlist', () => {
      const md = '<p>\ntest\n</p>\n\n<p class="class" title="title">test</p>'
      const html = { img: ['src'], p: ['class'] }

      it('allows tags and attributes in allowlist', () => {
        const doc = createDocument(marp({ html }).render(md).html)

        expect(doc.querySelectorAll('p')).toHaveLength(2)
        expect(doc.querySelectorAll('p.class')).toHaveLength(1)
        expect(doc.querySelectorAll('p[title]')).toHaveLength(0)
      })

      it('allows using html option passed to markdown-it option', () => {
        const doc = createDocument(marp({ markdown: { html } }).render(md).html)

        expect(doc.querySelectorAll('p')).toHaveLength(2)
        expect(doc.querySelectorAll('p.class')).toHaveLength(1)
        expect(doc.querySelectorAll('p[title]')).toHaveLength(0)
      })

      it('renders void element with normalized', () => {
        const m = marp({ html })

        expect(m.render('<img src="a.png">').html).toContain(
          '<img src="a.png" />',
        )
        expect(m.render('<img class="test">').html).toContain('<img />')
        expect(m.render('<p>').html).toContain('<p>')
      })

      describe('when attributes are defined as object', () => {
        it('allows attributes in allowlist without defined false', () => {
          const instance = marp({ html: { p: { id: true, class: false } } })
          const { html } = instance.render('<p id="id" class="class"></p>')

          expect(html).toContain('<p id="id"></p>')
        })

        it('applies custom sanitizer to attributes when function is defined', () => {
          const instance = marp({ html: { p: { id: () => 'sanitized' } } })
          const { html } = instance.render('<p id></p>')

          expect(html).toContain('<p id="sanitized"></p>')
        })
      })

      describe('when <script> tag is allowed', () => {
        const m = marp({ html: { script: ['type'] } })

        it('does not escape JavaScript special character within valid <script> HTML block', () => {
          const { html: $script, comments: comments$script } = m.render(
            "<script><!--\nconst script = '<b>test</b>'\n--></script>",
          )
          expect($script).toContain("const script = '<b>test</b>'")
          expect(comments$script[0]).toHaveLength(0)

          // Complex comment
          const complexComment = `
  <!--
  function complex(a,b)
  {

    if (a < b && a < 0) then {
      return 1;

    } else {

      return 0;
    }
  }

  // ex
  >
  `.trim()
          const { html: $complex } = m.render(
            `<script>${complexComment}</script>`,
          )
          expect($complex).toContain(complexComment)

          // Case-insensitive tag names, attributes w/ filter, and script without comment
          const attrsAndScriptWithoutComment = `
<SCRIPT
  type="text/javascript"
  data-script="true">
    console.log(2 > 1 && 1 < 2)
</Script>
`.trim()
          const { html: $attrAndScript } = m.render(
            attrsAndScriptWithoutComment,
          )
          expect($attrAndScript).toContain('<script type="text/javascript">')
          expect($attrAndScript).toContain('console.log(2 > 1 && 1 < 2)')

          // Including incorrect closing (may be malicious)
          const { html: $incorrectClosing } = m.render(
            '<script></script><b>bypass whitelist</b></script>',
          )
          expect($incorrectClosing).toContain(
            '&lt;b&gt;bypass whitelist&lt;/b&gt;',
          )
        })

        it('does escape JavaScript special character if <script> HTML block has trailing contents', () => {
          // ref: https://spec.commonmark.org/0.31.2/#example-178
          const withTrailingContents = `
  <script>
    console.log(2 > 1);
  </script> trailing <a href="https://example.com">link</a>
  `.trim()
          const { html } = m.render(withTrailingContents)

          expect(html).toContain('console.log(2 &gt; 1);')
          expect(html).toContain(
            // Follow allowlist
            '</script> trailing &lt;a href="https://example.com"&gt;link&lt;/a&gt;',
          )
        })
      })
    })

    describe("with markdown-it's xhtmlOut option as false", () => {
      const m = marp({ markdown: { xhtmlOut: false } })

      it('does not normalize void element', () => {
        expect(m.render('<br>').html).toContain('<br>')
        expect(m.render('<br />').html).toContain('<br />')
        expect(m.render('<br class="sanitize">').html).toContain(
          '<br class="sanitize">',
        )
        expect(m.render("<br class='sanitize'>").html).toContain(
          '<br class="sanitize">',
        )
        expect(m.render('<br></br>').html).toContain('<br></br>')
      })
    })

    it('allows overriding html option through markdown-it instance', () => {
      const instance = marp()
      instance.markdown.set({ html: { b: [] } })

      const { html } = instance.render('<b>abc</b>')
      expect(createDocument(html).querySelectorAll('b')).toHaveLength(1)
    })
  })

  describe('math option', () => {
    const inline = "Euler's equation is defined as $e^{i\\pi}+1=0$."
    const block = '$$\nc=\\sqrt{a^2+b^2}\n$$'

    describe('with MathJax (default)', () => {
      it('renders math typesetting by MathJax', () => {
        for (const instance of [
          marp(),
          marp({ math: true }),
          marp({ math: 'mathjax' }),
          marp({ math: {} }),
          marp({ math: { lib: 'mathjax' } }),
        ]) {
          const { html } = instance.render(`${inline}\n\n${block}`)
          const doc = createDocument(html)

          expect(doc.querySelectorAll('.MathJax')).toHaveLength(2)
        }
      })

      it('injects MathJax css', () => {
        const { css } = marp({ math: 'mathjax' }).render(block)
        expect(css).toContain('mjx-container')
      })

      it('has a unique context for macro by Markdown rendering', () => {
        const instance = marp({ math: 'mathjax' })

        const plain = createDocument(
          instance.render('$x^2$').html,
        ).querySelector('mjx-container')!.innerHTML

        const defined = createDocument(
          instance.render('$\\def\\foo{x^2}$ $\\foo$').html,
        ).querySelectorAll('mjx-container')[1].innerHTML

        expect(defined).toBe(plain)

        // Defined command through \def in another rendering cannot use
        const notDefined = createDocument(
          instance.render('$\\foo$').html,
        ).querySelector('mjx-container')!.innerHTML

        expect(notDefined).not.toBe(plain)
      })

      describe('math global directive', () => {
        it('allows to switch rendering library from katex to mathjax', () => {
          const instance = marp({ math: 'katex' })
          const { html, css } = instance.render(
            `<!-- math: mathjax -->\n\n${inline}\n\n${block}`,
          )
          const doc = createDocument(html)

          expect(doc.querySelectorAll('.MathJax')).toHaveLength(2)
          expect(doc.querySelectorAll('.katex')).not.toHaveLength(2)

          expect(css).toContain('mjx-container')
          expect(css).not.toContain('.katex')
        })

        it('allows to switch rendering library from mathjax to katex', () => {
          const instance = marp({ math: 'mathjax' })
          const { html, css } = instance.render(
            `<!-- math: katex -->\n\n${inline}\n\n${block}`,
          )
          const doc = createDocument(html)

          expect(doc.querySelectorAll('.MathJax')).not.toHaveLength(2)
          expect(doc.querySelectorAll('.katex')).toHaveLength(2)

          expect(css).not.toContain('mjx-container')
          expect(css).toContain('.katex')
        })

        it('ignores if defined unknown keyword', () => {
          const katex = marp({ math: 'katex' })

          for (const keyword of ['unknown', 'false', 'true']) {
            const katexRendered = katex.render(
              `<!-- math: ${keyword} -->\n\n${inline}`,
            )
            const docKatex = createDocument(katexRendered.html)

            expect(docKatex.querySelectorAll('.MathJax')).not.toHaveLength(1)
            expect(docKatex.querySelectorAll('.katex')).toHaveLength(1)

            expect(katexRendered.css).not.toContain('mjx-container')
            expect(katexRendered.css).toContain('.katex')
          }
        })
      })

      describe('when math typesetting syntax is not using', () => {
        it('does not inject MathJax css', () =>
          expect(
            marp({ math: 'mathjax' }).render('plain text').css,
          ).not.toContain('mjx-container'))
      })
    })

    describe('with KaTeX', () => {
      const pickKaTeXWebFont = (css: string) => {
        const walkedUrls: string[] = []
        const walkerPlugin = {
          postcssPlugin: 'postcss-katex-walker',
          AtRule: (rule) => {
            if (rule.name === 'font-face') {
              rule.walkDecls('src', (e) => {
                if (e.value.includes('KaTeX')) walkedUrls.push(e.value)
              })
            }
          },
        }

        // eslint-disable-next-line @typescript-eslint/no-unused-expressions
        postcss([walkerPlugin]).process(css, { from: undefined }).css

        return walkedUrls
      }

      it('renders math typesetting by KaTeX', () => {
        for (const instance of [
          marp({ math: 'katex' }),
          marp({ math: { lib: 'katex' } }),
        ]) {
          const { html } = instance.render(`${inline}\n\n${block}`)
          const doc = createDocument(html)

          expect(doc.querySelectorAll('.katex')).toHaveLength(2)
        }
      })

      it('injects KaTeX css with replacing web font URL to CDN', () => {
        const { css } = marp({ math: 'katex' }).render(block)
        expect(css).toContain('.katex')

        const katexFonts = pickKaTeXWebFont(css)
        for (const url of katexFonts) {
          expect(url).toContain('https://cdn.jsdelivr.net/npm/katex')
        }

        expect(katexFonts).toMatchSnapshot('katex-css-cdn')
      })

      it('has a unique context for macro by Markdown rendering', () => {
        const instance = marp({ math: 'katex' })

        const plain = createDocument(
          instance.render('$x^2$').html,
        ).querySelector('.katex-html')!.innerHTML

        // KaTeX can modify macros through \gdef
        const globallyDefined = createDocument(
          instance.render('$\\gdef\\foo{x^2}$ $\\foo$').html,
        ).querySelectorAll('.katex-html')[1].innerHTML

        expect(globallyDefined).toBe(plain)

        // Defined command through \gdef in another rendering cannot use
        const notDefined = createDocument(
          instance.render('$\\foo$').html,
        ).querySelector('.katex-html')!.innerHTML

        expect(notDefined).not.toBe(plain)
      })

      describe('when math typesetting syntax is not using', () => {
        it('does not inject KaTeX css', () =>
          expect(
            marp({ math: 'katex' }).render('plain text').css,
          ).not.toContain('.katex'))
      })

      describe('with katexOption', () => {
        it('renders KaTeX with specified option', () => {
          const instance = marp({
            math: {
              lib: 'katex',
              katexOption: { macros: { '\\RR': '\\mathbb{R}' } },
            },
          })
          const { html } = instance.render(`# $\\RR$\n\n## $\\mathbb{R}$`)
          const doc = createDocument(html)

          for (const annotation of Array.from(
            doc.querySelectorAll('annotation'),
          )) {
            annotation.remove()
          }

          const h1 = doc.querySelector('h1')!
          const h2 = doc.querySelector('h2')!
          expect(h1.innerHTML).toBe(h2.innerHTML)
        })

        describe('when throwOnError is true', () => {
          const instance = marp({
            math: { lib: 'katex', katexOption: { throwOnError: true } },
          })

          it('fallbacks to plain text on raising error', () => {
            const warnSpy = jest
              .spyOn(console, 'warn')
              .mockImplementation(() => {})

            const inlineHTML = instance.render('# Fallback to text $}$!').html
            const docInline = createDocument(inlineHTML)

            expect(warnSpy.mock.calls).toHaveLength(1)
            expect(docInline.querySelector('h1')!.textContent).toBe(
              'Fallback to text }!',
            )

            const blockHTML = instance.render('$$\n}\n$$').html
            const docBlock = createDocument(blockHTML)
            const blockText = docBlock.querySelector('p')!.textContent

            expect(warnSpy.mock.calls).toHaveLength(2)
            expect(blockText.trim()).toBe('}')
          })
        })
      })

      describe('with katexFontPath', () => {
        const katexFontPath = '/resources/fonts/'

        it('replaces KaTeX web font URL with specified path', () => {
          const instance = marp({ math: { lib: 'katex', katexFontPath } })
          const { css } = instance.render(block)

          const katexFonts = pickKaTeXWebFont(css)
          for (const url of katexFonts) expect(url).toContain(katexFontPath)

          expect(katexFonts).toMatchSnapshot('katex-css-replace')
        })

        describe('as false', () => {
          it('does not replace KaTeX web font URL', () => {
            const instance = marp({
              math: { lib: 'katex', katexFontPath: false },
            })
            const { css } = instance.render(block)

            const katexFonts = pickKaTeXWebFont(css)
            for (const url of katexFonts) expect(url).toContain('fonts/')

            expect(katexFonts).toMatchSnapshot('katex-css-noops')
          })
        })
      })
    })

    describe('with false', () => {
      const instance = marp({ math: false })

      it('does not render KaTeX', () => {
        const inlineHTML = instance.render(`# ${inline}`).html
        const docInline = createDocument(inlineHTML)

        expect(docInline.querySelectorAll('.katex')).toHaveLength(0)
        expect(docInline.querySelector('h1')!.textContent).toContain(inline)

        const blockHTML = instance.render(block).html
        const docBlock = createDocument(blockHTML)

        expect(docBlock.querySelectorAll('.katex')).toHaveLength(0)
        expect(docBlock.querySelector('section')!.textContent).toContain(block)
      })

      it('does not inject KaTeX css', () => {
        const { css } = instance.render(`${inline}\n\n${block}`)
        expect(css).not.toContain('.katex')
      })
    })
  })

  describe('script option', () => {
    it('injects <script> tag for browser context to rendered Markdown by default', () => {
      for (const rendered of [
        marp().render('\n---').html,
        marp().render('\n---', { htmlAsArray: true }).html[1], // Injects to the last page
        marp({ inlineSVG: false }).render('\n---').html,
        marp({ inlineSVG: false }).render('\n---', { htmlAsArray: true })
          .html[1],
      ]) {
        const doc = createDocument(rendered)
        const scripts = doc.querySelectorAll('script')
        expect(scripts).toHaveLength(1)
        const script = scripts[0]
        expect(script.innerHTML).toBe(browserScript)
        expect(script.getAttribute('defer')).toBeNull()
        expect(script.getAttribute('nonce')).toBeNull()
      }
    })

    describe('when passed false', () => {
      it('does not inject <script> tag', () => {
        const doc = createDocument(marp({ script: false }).render('').html)
        expect(doc.querySelectorAll('script')).toHaveLength(0)
      })
    })

    describe('when passed object', () => {
      describe('with source option', () => {
        it('injects <script> tag for jsDelivr CDN', () => {
          const instance = marp({ script: { source: 'cdn' } })
          const doc = createDocument(instance.render('').html)
          const scripts = doc.querySelectorAll('script')
          expect(scripts).toHaveLength(1)
          const script = scripts[0]
          expect(script.innerHTML).toBe('')
          expect(script.getAttribute('src')).toMatch(
            /^https:\/\/cdn\.jsdelivr\.net\/npm\/@marp-team\/marp-core@.+\/lib\/browser\.js$/,
          )
          expect(script.hasAttribute('defer')).toBe(true)
        })
      })

      describe('with nonce option', () => {
        it('adds passed nonce to <script> tag', () => {
          for (const rendered of [
            marp({ script: { nonce: 'test' } }).render('').html,
            marp({ script: { nonce: 'test', source: 'cdn' } }).render('').html,
          ]) {
            const doc = createDocument(rendered)
            expect(doc.querySelector('script')!.getAttribute('nonce')).toBe(
              'test',
            )
          }
        })
      })
    })
  })

  describe('slug option', () => {
    it('makes slugs for headings by default', () => {
      const { html } = marp().render('# a\n\n---\n\n## b\n\n---\n\n### a')
      const doc = createDocument(html)

      expect(doc.querySelector('h1')!.getAttribute('id')).toBe('a')
      expect(doc.querySelector('h2')!.getAttribute('id')).toBe('b')
      expect(doc.querySelector('h3')!.getAttribute('id')).toBe('a-1')
    })

    describe('with undefined (default)', () => {
      it('makes slugs for headings', () => {
        const { html } = marp({ slug: undefined }).render('# a\n\n---\n\n## b')
        const doc = createDocument(html)

        expect(doc.querySelector('h1')!.getAttribute('id')).toBe('a')
        expect(doc.querySelector('h2')!.getAttribute('id')).toBe('b')
      })
    })

    describe('with false', () => {
      it('does not make slugs for headings', () => {
        const { html } = marp({ slug: false }).render('# a\n\n---\n\n## b')
        const doc = createDocument(html)

        expect(doc.querySelector('h1')!.getAttribute('id')).toBeNull()
        expect(doc.querySelector('h2')!.getAttribute('id')).toBeNull()
      })
    })

    describe('with custom slugifier', () => {
      it('makes slugs for headings by custom slugifier', () => {
        const slugifier = (s: string) => `custom:${s}`
        const { html } = marp({ slug: slugifier }).render('# abc')
        const doc = createDocument(html)

        expect(doc.querySelector('h1')!.getAttribute('id')).toBe('custom:abc')
      })
    })

    describe('with option object', () => {
      it('allows slugifier option', () => {
        const slugifier = (s: string) => `custom:${s}`

        expect(marp({ slug: { slugifier } }).render('# abc').html).toBe(
          marp({ slug: slugifier }).render('# abc').html,
        )
      })

      it('allows postSlugify option, to deal with duplicate slugs', () => {
        const postSlugify = (s: string, i: number) => `${'-'.repeat(i)}${s}`
        const { html } = marp({ slug: { postSlugify } }).render(
          '# abc\n\n---\n\n## abc\n\n---\n\n### abc',
        )
        const doc = createDocument(html)

        expect(doc.querySelector('h1')!.getAttribute('id')).toBe('abc')
        expect(doc.querySelector('h2')!.getAttribute('id')).toBe('-abc')
        expect(doc.querySelector('h3')!.getAttribute('id')).toBe('--abc')
      })
    })

    describe('with duplicated slug with slide anchor', () => {
      it('adds index to duplicated slug', () => {
        const { html } = marp().render('# 1')
        const doc = createDocument(html)

        expect(doc.querySelector('h1')!.getAttribute('id')).toBe('1-1')
      })

      it('recongizes custom anchor generation', () => {
        const { html } = marp({ anchor: (i) => `slide-${i + 1}` }).render(
          '# Slide 1',
        )
        const doc = createDocument(html)

        expect(doc.querySelector('h1')!.getAttribute('id')).toBe('slide-1-1')
      })
    })

    describe('with <!--fit--> annotation', () => {
      it('ignores the annotation comment in the slug', () => {
        const { html } = marp().render('# <!--fit--> a')
        const doc = createDocument(html)

        expect(doc.querySelector('h1')!.getAttribute('id')).toBe('a')
      })
    })

    describe('when the heading tokens has surrounded a non inline token', () => {
      it('ignores non inline elements in the slug', () => {
        const { html } = marp()
          .use((md) => {
            md.core.ruler.before('marp_slug', 'marp_test', (state) => {
              for (let i = 0; i < state.tokens.length; i += 1) {
                if (state.tokens[i].type === 'heading_open') {
                  const token = new state.Token('test', '', 0)
                  token.content = 'test'
                  state.tokens.splice(i + 1, 0, token)
                }
              }
            })
          })
          .render('# abc')

        const doc = createDocument(html)
        expect(doc.querySelector('h1')!.getAttribute('id')).toBe('abc')
      })
    })
  })

  describe('Auto scaling', () => {
    describe('when fit comment keyword contains in heading (Fitting header)', () => {
      const baseMd = '# <!--fit--> fitting'

      for (const markdown of [
        baseMd,
        `text\n\n${baseMd}`, // Fitting header with content
        `${baseMd}\n\n## <!--fit--> fitting2`, // Multiple headers
      ]) {
        it('adds attributes for heading custom element', () => {
          const { html, comments } = marp().render(markdown)
          const h1s = createDocument(html).querySelectorAll('h1')
          expect(h1s).toHaveLength(1)
          const h1 = h1s[0]
          expect(h1.getAttribute('is')).toBe('marp-h1')
          expect(h1.matches('[data-auto-scaling]')).toBe(true)
          expect(h1.textContent).toContain('fitting')

          expect(comments[0]).toHaveLength(0)
        })

        it('does not add attributes for heading custom element if disabled inlineSVG mode', () => {
          const doc = createDocument(
            marp({ inlineSVG: false }).render(markdown).html,
          )

          expect(doc.querySelector('h1')!.getAttribute('is')).not.toBe(
            'marp-h1',
          )
          expect(doc.querySelector('h1')!.textContent).toContain('fitting')
        })
      }
    })

    describe('with code block (Auto scaling for code block)', () => {
      const markdown = '\tCODE BLOCK'

      it('adds attributes for pre custom element', () => {
        const doc = createDocument(marp().render(markdown).html)
        const pres = doc.querySelectorAll('pre')
        expect(pres).toHaveLength(1)
        const pre = pres[0]
        expect(pre.getAttribute('is')).toBe('marp-pre')
        expect(pre.matches('[data-auto-scaling="downscale-only"]')).toBe(true)
        expect(pre.textContent).toContain('CODE BLOCK')
      })

      it('does not add attributes for pre custom element if disabled inlineSVG mode', () => {
        const doc = createDocument(
          marp({ inlineSVG: false }).render(markdown).html,
        )
        const pre = doc.querySelector('pre')!

        expect(pre.getAttribute('is')).not.toBe('marp-pre')
        expect(pre.matches('[data-auto-scaling]')).toBe(false)
        expect(pre.textContent).toContain('CODE BLOCK')
      })

      it('does not add attributes for pre custom element if not enabled auto scaling by theme metadata', () => {
        const instance = marp()
        instance.themeSet.add('/* @theme test */')

        const doc = createDocument(
          instance.render(`<!-- theme: test -->\n\n${markdown}`).html,
        )
        const pre = doc.querySelector('pre')!

        expect(pre.getAttribute('is')).not.toBe('marp-pre')
        expect(pre.matches('[data-auto-scaling]')).toBe(false)
        expect(pre.textContent).toContain('CODE BLOCK')
      })
    })

    describe('with fence (Auto scaling for fence)', () => {
      const markdown = '```typescript\nconst a = 1\n```'

      it('adds attributes for pre custom element', () => {
        const doc = createDocument(marp().render(markdown).html)
        const pres = doc.querySelectorAll('pre')
        expect(pres).toHaveLength(1)
        const pre = pres[0]
        expect(pre.getAttribute('is')).toBe('marp-pre')
        expect(pre.matches('[data-auto-scaling="downscale-only"]')).toBe(true)
        expect(pre.textContent).toContain('const a = 1')
      })

      it('does not add attributes for pre custom element if disabled inlineSVG mode', () => {
        const doc = createDocument(
          marp({ inlineSVG: false }).render(markdown).html,
        )
        const pre = doc.querySelector('pre')!

        expect(pre.getAttribute('is')).not.toBe('marp-pre')
        expect(pre.matches('[data-auto-scaling]')).toBe(false)
        expect(pre.textContent).toContain('const a = 1')
      })

      it('does not add attributes for pre custom element if not enabled auto scaling by theme metadata', () => {
        const instance = marp()
        instance.themeSet.add('/* @theme test */')

        const doc = createDocument(
          instance.render(`<!-- theme: test -->\n\n${markdown}`).html,
        )
        const pre = doc.querySelector('pre')!

        expect(pre.getAttribute('is')).not.toBe('marp-pre')
        expect(pre.matches('[data-auto-scaling]')).toBe(false)
        expect(pre.textContent).toContain('const a = 1')
      })
    })

    describe('with KaTeX math block', () => {
      const markdown = '$$ y=ax^2 $$'

      it('adds attributes for span custom element', () => {
        const doc = createDocument(
          marp({ math: 'katex' }).render(markdown).html,
        )
        const katexs = doc.querySelectorAll('span.katex-display')
        expect(katexs).toHaveLength(1)
        const katex = katexs[0]
        expect(katex.getAttribute('is')).toBe('marp-span')
        expect(katex.matches('[data-auto-scaling="downscale-only"]')).toBe(true)
      })

      it('does not add attributes for span custom element if disabled inlineSVG mode', () => {
        const doc = createDocument(
          marp({ math: 'katex', inlineSVG: false }).render(markdown).html,
        )
        const katex = doc.querySelector('span.katex-display')!

        expect(katex.getAttribute('is')).not.toBe('marp-span')
        expect(katex.matches('[data-auto-scaling]')).toBe(false)
      })

      it('does not add attributes for span custom element if not enabled auto scaling by theme metadata', () => {
        const instance = marp({ math: 'katex' })
        instance.themeSet.add('/* @theme test */')

        const doc = createDocument(
          instance.render(`<!-- theme: test -->\n\n${markdown}`).html,
        )
        const katex = doc.querySelector('span.katex-display')!

        expect(katex.getAttribute('is')).not.toBe('marp-span')
        expect(katex.matches('[data-auto-scaling]')).toBe(false)
      })

      describe('with MathJax', () => {
        it('does not use custom element because it has already supported auto-scaling', () => {
          const doc = createDocument(
            marp({ math: 'mathjax' }).render(markdown).html,
          )
          expect(doc.querySelectorAll('[is="marp-span"]')).toHaveLength(0)
          expect(doc.querySelectorAll('[data-auto-scaling]')).toHaveLength(0)
        })
      })
    })

    describe('Postprocess for rendered css', () => {
      for (const el of Object.keys(elements)) {
        it(`replaces the selector for <${el}> to :is(${el}, marp-${el})`, () => {
          const decl = `${el} { color: #f00; }`

          // Custom theme
          const instance = marp({ minifyCSS: false })
          instance.themeSet.add(`/* @theme a */ ${decl}`)

          expect(instance.render('<!--theme: a-->').css).toContain(
            `:is(${el}, marp-${el})`,
          )

          // Inline style
          expect(instance.render(`<style>${decl}</style>`).css).toContain(
            `:is(${el}, marp-${el})`,
          )
        })
      }

      it('covers possible cases in complex selectors', () => {
        const transformedDecl = (decl: string) => {
          const instance = marp({ minifyCSS: false, container: false })
          const css = instance.render(`<style>${decl} {test: test}</style>`).css

          let ret: string | undefined

          // eslint-disable-next-line @typescript-eslint/no-unused-expressions
          postcss({
            postcssPlugin: 'transformed-decl',
            Declaration: {
              test: (decl) => {
                if (decl.parent?.type === 'rule') {
                  const { selectors } = decl.parent as Rule

                  ret = selectors
                    .map((sel) =>
                      sel.replace('svg > foreignObject > section ', ''),
                    )
                    .join(', ')
                }
              },
            },
          }).process(css, { from: undefined }).css

          return ret
        }

        // Matched cases
        expect(transformedDecl('h1')).toBe(':is(h1, marp-h1)')
        expect(transformedDecl('h1, h2')).toBe(
          ':is(h1, marp-h1), :is(h2, marp-h2)',
        )
        expect(transformedDecl('h1 > h1')).toBe(
          ':is(h1, marp-h1) > :is(h1, marp-h1)',
        )
        expect(transformedDecl('div:not(h1)')).toBe('div:not(:is(h1, marp-h1))')
        expect(transformedDecl(':is(h1, h2)')).toBe(
          ':is(:is(h1, marp-h1), :is(h2, marp-h2))',
        )
        expect(transformedDecl(':where(h1, h2)')).toBe(
          ':where(:is(h1, marp-h1), :is(h2, marp-h2))',
        )
        expect(transformedDecl('test::slotted(h1)')).toBe(
          'test::slotted(:is(h1, marp-h1))',
        )

        // Unmatched cases
        expect(transformedDecl('.h1')).toBe('.h1')
        expect(transformedDecl('#h1')).toBe('#h1')
        expect(transformedDecl('[is=h1]')).toBe('[is=h1]')
        expect(transformedDecl('h1-like')).toBe('h1-like')
        expect(transformedDecl('test:h1')).toBe('test:h1')
        expect(transformedDecl('test::h1')).toBe('test::h1')
        expect(transformedDecl('test::part(h1)')).toBe('test::part(h1)')
      })
    })
  })

  describe('minifyCSS option', () => {
    it('applies minifier to rendered css', () => {
      const enabled = marp({ minifyCSS: true })
      const disabled = marp({ minifyCSS: false })

      expect(enabled.render('').css.length).toBeLessThan(
        disabled.render('').css.length,
      )

      // Custom theme
      const customTheme =
        '/* @theme a */\n@media screen and (min-width : 768px)  { div { color: #f00; }  }'

      enabled.themeSet.add(customTheme)
      disabled.themeSet.add(customTheme)

      const enabledCss = enabled.render('<!-- theme: a -->').css
      const disabledCss = disabled.render('<!-- theme: a -->').css

      expect(disabledCss).toContain('div { color: #f00; }')
      expect(enabledCss).toContain('div{color:#f00}')
      expect(enabledCss.split('\n').length).toBeLessThan(
        disabledCss.split('\n').length,
      )
    })

    it('applies minifier by default', () => {
      const { css: minifiedCSS } = marp({ minifyCSS: true }).render('')
      const { css: defaultCSS } = marp().render('')

      expect(minifiedCSS).toBe(defaultCSS)
    })
  })

  describe('size global directive', () => {
    it('defines size custom global directive', () =>
      expect(marp().customDirectives.global.size).toBeTruthy())

    describe('with size directive as 4:3', () => {
      it('renders inline SVG with 960x720 size', () => {
        const expectSize = (html: string) => {
          expect(html).toContain('<foreignObject ')
          const element = createDocument(html).querySelector('foreignObject')!
          expect(element.getAttribute('width')).toBe('960')
          expect(element.getAttribute('height')).toBe('720')
        }

        const instance = marp()
        const md = (t: string) => `<!-- theme: ${t} -->\n<!-- size: 4:3 -->`

        const { html } = instance.render('<!-- size: 4:3 -->')
        expectSize(html)

        for (const theme of instance.themeSet.themes()) {
          const { html: themeHtml } = instance.render(md(theme.name))
          expectSize(themeHtml)
        }
      })
    })
  })

  describe('themeSet property', () => {
    const { themeSet } = new Marp()

    it('has default theme', () => {
      expect(themeSet.default).toBeTruthy()
      expect(themeSet.default).toBe(themeSet.get('default'))
    })
  })

  describe('#highlighter', () => {
    describe('when fence is rendered without lang', () => {
      const doc = createDocument(marp().markdown.render('```\n# test\n```'))

      it('does not highlight code', () =>
        expect(doc.querySelectorAll('code [class^="hljs-"]')).toHaveLength(0))
    })

    describe('when fence is rendered with specified lang', () => {
      const doc = createDocument(
        marp().markdown.render('```markdown\n# test\n```'),
      )

      it('highlights code with specified lang', () => {
        expect(doc.querySelectorAll('code.language-markdown')).toHaveLength(1)
        expect(doc.querySelectorAll('code .hljs-section')).toHaveLength(1)
      })
    })

    // Plain text rendering
    for (const lang of ['text', 'plain', 'noHighlight', 'no-highlight']) {
      describe(`when fence is rendered with ${lang} lang`, () => {
        const doc = createDocument(
          marp().markdown.render(`\`\`\`${lang}\n# test\n\`\`\``),
        )

        it('disables highlight', () =>
          expect(doc.querySelectorAll('code [class^="hljs-"]')).toHaveLength(0))
      })
    }

    describe('with highlight markdown option', () => {
      const instance = marp({ markdown: { highlight: () => 'CUSTOM' } })

      it('allows overriding highlighter', () =>
        expect(instance.markdown.render('```\ntest\n```')).toContain('CUSTOM'))
    })

    describe('with customized highlightjs instance', () => {
      const instance = marp()

      instance.highlightjs.registerAliases('marp-test', {
        languageName: 'javascript',
      })

      const doc = createDocument(
        instance.markdown.render('```marp-test\nconst a = 1;\n```'),
      )

      it('highlights code with customized highlightjs', () => {
        expect(doc.querySelectorAll('code.language-marp-test')).toHaveLength(1)
        expect(doc.querySelectorAll('code .hljs-keyword')).toHaveLength(1)
      })
    })

    describe('with overriden #highlighter', () => {
      const instance = marp()

      instance.highlighter = (code, lang, attrs) => {
        expect(code.trim()).toBe('test')
        expect(lang).toBe('markdown')
        expect(attrs).toBe('{attrs}')

        return '<b class="customized">customized</b>'
      }

      const doc = createDocument(
        instance.markdown.render('```markdown {attrs}\ntest\n```'),
      )

      it('highlights with custom highlighter', () =>
        expect(doc.querySelectorAll('code .customized')).toHaveLength(1))
    })
  })

  describe('get #highlightjs', () => {
    it('returns highlight.js instance', () => {
      const instance = marp()

      expect(instance.highlightjs.highlight).toBeInstanceOf(Function)
      expect(instance.highlightjs.versionString).toMatchInlineSnapshot(
        `"11.12.0"`,
      )
    })

    it('has registered all highlight languages as same as highlight.js module', () => {
      const instance = marp()

      const moduleLanguages = highlightjs.listLanguages()
      const languages = instance.highlightjs.listLanguages()

      expect(languages).toHaveLength(moduleLanguages.length)
      moduleLanguages.forEach((lang) => expect(languages).toContain(lang))
    })

    it('does not pollute global highlight.js instance even if extended an instance of highlight.js resolved by #highlightjs', () => {
      const instance = marp()

      instance.highlightjs.registerAliases('marp-test', {
        languageName: 'javascript',
      })

      expect(instance.highlightjs.getLanguage('marp-test')?.name).toBe(
        'JavaScript',
      )
      expect(highlightjs.getLanguage('marp-test')?.name).toBeUndefined()
    })
  })
})
