import { Marpit } from '@marp-team/marpit'
import { transformerNotationHighlight } from '@shikijs/transformers'
import { createDocument } from 'domino'
import { Marp, MarpOptions } from '../src/marp'
import { katexMarpCorePlugin } from '../src/plugins/katex'
import { mathJaxMarpCorePlugin } from '../src/plugins/mathjax'
import { mermaidMarpCorePlugin } from '../src/plugins/mermaid'
import { shikiMarpCorePlugin } from '../src/plugins/shiki'

describe('Marp (Base)', () => {
  const marp = (opts?: MarpOptions): Marp => new Marp(opts)

  it('extends Marpit', () => expect(marp()).toBeInstanceOf(Marpit))

  describe('Plugin features', () => {
    it('has no highlights in the code block', () => {
      const { html } = marp().render(
        '```javascript\nconsole.log("Hello, world!")\n```',
      )
      const doc = createDocument(html)

      expect(doc.querySelector('code')!.children).toHaveLength(0)
    })

    it('has no mermaid diagram SVG in the code block', () => {
      const { html } = marp().render(
        '```mermaid\nsequenceDiagram\nAlice->>Bob: Hello Bob, how are you?\nBob-->>Alice: I am good thanks!\n```',
      )
      const doc = createDocument(html)

      expect(doc.querySelector('code')!.children).toHaveLength(0)
    })

    describe('Math plugins', () => {
      it('has no inline math formula', () => {
        const { html } = marp().render('$y=ax^2$')
        const doc = createDocument(html)

        expect(doc.querySelector('p')!.children).toHaveLength(0)
        expect(doc.querySelector('p')!.textContent).toBe('$y=ax^2$')
      })

      it('has no math formula block', () => {
        const { html } = marp().render('$$ y=ax^2 $$')
        const doc = createDocument(html)

        expect(doc.querySelector('p')!.children).toHaveLength(0)
        expect(doc.querySelector('p')!.textContent).toBe('$$ y=ax^2 $$')
      })

      describe('when a math plugin is used', () => {
        const marpWithMath: typeof marp = (opts?) =>
          new Marp(opts).use(katexMarpCorePlugin())

        it('renders math formula always in a registered math library', () => {
          const inlineDoc = createDocument(
            marpWithMath().render('$y=x^2$').html,
          )
          expect(inlineDoc.querySelector('.katex-html')!.children).toHaveLength(
            2,
          )

          const blockDoc = createDocument(
            marpWithMath().render('$$ y=x^2 $$').html,
          )
          expect(blockDoc.querySelector('.katex-html')!.children).toHaveLength(
            2,
          )

          const mathjaxOptDoc = createDocument(
            marpWithMath({ math: 'mathjax' }).render('$y=x^2$').html,
          )
          expect(
            mathjaxOptDoc.querySelector('.katex-html')!.children,
          ).toHaveLength(2)

          const mathjaxDirectiveDoc = createDocument(
            marpWithMath().render('<!-- math: mathjax -->\n\n$y=x^2$').html,
          )
          expect(
            mathjaxDirectiveDoc.querySelector('.katex-html')!.children,
          ).toHaveLength(2)
        })
      })
    })

    describe('Shiki plugin', () => {
      const marpWithShiki: typeof marp = (opts?) =>
        new Marp(opts).use(shikiMarpCorePlugin())

      it('allows customizing Shiki transformers by Marp.shikiTransformers member', () => {
        const marpShiki = marpWithShiki()
        const marpShikiWithTransformer = marpWithShiki().use(
          ({ marpit: marp }) => {
            marp.shikiTransformers.push(transformerNotationHighlight())
          },
        )

        const doc1 = createDocument(
          marpShiki.render(
            `
\`\`\`javascript {2-3}
console.log("Line 1");
console.log("Line 2");
console.log("Line 3");
\`\`\`
`.trim(),
          ).html,
        )

        const doc2 = createDocument(
          marpShikiWithTransformer.render(
            `
\`\`\`javascript
console.log("Line 1");
console.log("Line 2"); // [!code highlight]
console.log("Line 3"); // [!code highlight]
\`\`\`
`.trim(),
          ).html,
        )

        expect(doc1.querySelectorAll('.line.highlighted')).toHaveLength(
          doc2.querySelectorAll('.line.highlighted').length,
        )
      })
    })

    describe('Mermaid plugin', () => {
      it('renders a Mermaid diagram', () => {
        const instance = marp().use(mermaidMarpCorePlugin())
        const { html } = instance.render(
          '~~~mermaid\nflowchart LR\nA --> B\n~~~',
        )
        expect(createDocument(html).querySelector('svg.pele')).toBeTruthy()
      })

      it('keeps math block in labels as text without a math plugin', () => {
        const instance = marp().use(mermaidMarpCorePlugin())
        const { html } = instance.render(
          '~~~mermaid\nflowchart LR\nA["$$x$$"]\n~~~',
        )
        expect(
          createDocument(html).querySelector('svg.pele')!.textContent,
        ).toContain('$$x$$')
      })

      it('renders math block in labels as math SVG with MathJax plugin', () => {
        const instance = marp({ math: 'katex' })
          .use(mermaidMarpCorePlugin())
          .use(mathJaxMarpCorePlugin())
        const { html } = instance.render(
          '~~~mermaid\nflowchart LR\nA["$$x$$"]\n~~~',
        )
        expect(
          createDocument(html).querySelector('svg.pele svg.pele-math > svg'),
        ).toBeTruthy()
      })
    })
  })
})
