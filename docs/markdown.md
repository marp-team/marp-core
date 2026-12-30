# Markdown features

This guide covers Markdown features available to authors writing slides with Marp Core.

> [!NOTE]
> For basic slide syntax, directives, and image syntax inherited from Marpit framework, see the [Marpit documentation](https://marpit.marp.app/markdown).

- 📦 [**Built-in features**](#built-in-features)
  - [Marp Markdown](#marp-markdown)
  - [Themes](#themes)
  - [Emoji](#emoji)
  - [Slide size](#slide-size)
  - [Auto-scaling](#auto-scaling)

* 🧩 [**Optional features by core plugins**](#optional-features-by-core-plugins)
  - [Syntax highlighting](#syntax-highlighting)
  - [Mermaid diagrams](#mermaid-diagrams)
  - [Math typesetting](#math-typesetting)

---

# Built-in features

## Marp Markdown

Marp Markdown is based on [Marpit Markdown](https://marpit.marp.app/markdown) and [CommonMark](https://commonmark.org/). Marp Core changes the defaults as follows:

- **Changes from Marpit Markdown**
  - Enabled [inline SVG slide](https://marpit.marp.app/inline-svg), [CSS container query support and loose YAML parsing](https://marpit-api.marp.app/marpit#Marpit) by default.

* **Changes from CommonMark**
  - Supports [GitHub Flavored Markdown](https://github.github.com/gfm/) [tables](https://github.github.com/gfm/#tables-extension-) and [strikethrough](https://github.github.com/gfm/#strikethrough-extension-).
  - Line breaks in paragraph will convert to `<br>` tag.
  - Generates GitHub-like IDs for headings (slugifications).
  - Allows only known-safe HTML elements and attributes by default.

Applications can change these defaults through [constructor options](./configuration.md#constructor-options).

## [Themes]

[themes]: #themes

Marp Core includes 3 built-in themes:

<table>
  <thead>
    <tr>
      <th align="center">Default</th>
      <th align="center">Gaia</th>
      <th align="center">Uncover</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center"><img src="./assets/themes/default.png" width="180" alt="Default theme" /></td>
      <td align="center"><img src="./assets/themes/gaia.png" width="180" alt="Gaia theme" /></td>
      <td align="center"><img src="./assets/themes/uncover.png" width="180" alt="Uncover theme" /></td>
    </tr>
    <tr>
      <td align="center"><code>&lt;!-- theme: default --&gt;</code></td>
      <td align="center"><code>&lt;!-- theme: gaia --&gt;</code></td>
      <td align="center"><code>&lt;!-- theme: uncover --&gt;</code></td>
    </tr>
  </tbody>
</table>

See [themes documentation][themes] for details.

## Emoji

Emoji shortcodes such as `:smile:` and Unicode emoji such as 😄 are converted to SVG images provided by [Twemoji](https://github.com/jdecked/twemoji). This keeps emoji rendering sharp and consistent across output formats.

Applications can change shortcode, Unicode, and Twemoji behavior through the [`emoji` constructor option](./configuration.md#emoji).

## Slide size

Use the `size` global directive to select a size preset defined by the current theme:

```markdown
---
theme: gaia
size: 4:3
---

# A traditional 4:3 slide
```

Every [built-in theme][themes] provides **`16:9`** (1280×720: default) and **`4:3`** (960×720) presets.

Theme authors can [define custom presets](./theme-authoring.md#slide-size-presets).

## Auto-scaling

The auto-scaling feature helps block content fit seamlessly into your slides.

While this feature depends on theme support, it is natively supported by all [built-in themes][themes]. Theme authors should see [how to enable auto scaling](./theme-authoring.md#auto-scaling) by setting `@auto-scaling` metadata.

### Fitting header

Add `<!-- fit -->` inside a heading (`#` ~ `######`) to scale it to the slide width:

```markdown
# <!-- fit --> Fitting header
```

### Auto-shrink blocks

Some wide blocks are automatically shrunk when the theme enables their corresponding auto scaling features.

- **Code block**
- **KaTeX math block** (when [the KaTeX plugin](#math-typesetting) is registered)

> [!NOTE]
>
> - Auto scaling is only horizontal. Content may still overflow the bottom of a slide.
> - If [`inlineSVG` option](https://marpit.marp.app/inline-svg) was disabled, auto scaling will not be applied.

---

# Optional features by core plugins

## Syntax highlighting

> **Requirements: `@marp-team/marp-core/plugins/shiki`** plugin and `shiki` dependency (`npm install --save shiki`)

A code fence is highlighted when its info string contains a supported language identifier.

````markdown
```js
import { Marp } from '@marp-team/marp-core'
import shiki from '@marp-team/marp-core/plugins/shiki'

const marp = new Marp().use(shiki())
const { html, css } = marp.render('# Hello, Marp!')
```
````

<p align="center"><img src="./assets/syntax-highlighting.webp" alt="Syntax highlighting" width="640" /></p>

Refer to [Shiki's language list](https://shiki.style/languages) for supported identifiers.

Colors for syntax highlighting can be customized with [CSS variables](./theme-authoring.md#syntax-highlighting).

### Line highlighting

Add a space-separated `{}` attribute after the language.

````markdown
```js {2,4-5}
import { Marp } from '@marp-team/marp-core'
import shiki from '@marp-team/marp-core/plugins/shiki'

const marp = new Marp().use(shiki())
const { html, css } = marp.render('# Hello, Marp!')
```
````

<p align="center"><img src="./assets/line-highlighting.webp" alt="Highlighted lines in a code block" width="640" /></p>

## Mermaid diagrams

> **Requirements: `@marp-team/marp-core/plugins/mermaid` plugin** and `pele` dependency (`npm install --save pele`)

Use a `mermaid` code fence to draw a [Mermaid](https://mermaid.ai/open-source/) diagram in a slide. Marp Core uses [Pele](https://pele.run/) to render diagrams as SVG.

````markdown
```mermaid
graph LR
  M[Marpit framework] --> C{Marp Core}
  C --> CLI[Marp CLI]
  C --> VS[Marp for VS Code]
  C --> O[[Your own app]]
```
````

<p align="center"><img src="./assets/mermaid/flowchart.webp" alt="An example of flowchart diagram" width="560" /></p>

### Examples

<table>
  <thead>
    <tr>
      <th align="center">Mindmap</th>
      <th align="center">Gantt chart</th>
      <th align="center">Pie chart</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center"><img src="./assets/mermaid/mindmap.webp" alt="An example of mindmap diagram" width="280" /></td>
      <td align="center"><img src="./assets/mermaid/gantt.webp" alt="An example of gantt chart diagram" width="320" /></td>
      <td align="center"><img src="./assets/mermaid/pie.webp" alt="An example of pie chart diagram" width="280" /></td>
    </tr>
    <tr>
<td valign="top">

````markdown
```mermaid
mindmap
  root((Marp))
    Write
      Markdown
      Speaker notes
    Style
      Themes
      Custom CSS
    Export
      HTML
      PDF
      PowerPoint
```
````

</td>
<td valign="top">

````markdown
```mermaid
gantt
  dateFormat YYYY-MM-DD
  axisFormat %b %d
  section Slides
  Outline        :done, outline, 2026-06-01, 2d
  Write Markdown :draft, after outline, 4d
  Apply theme    :active, theme, after draft, 3d
  section Delivery
  Rehearse       :crit, practice, after theme, 3d
  Export PDF     :after practice, 2d
```
````

</td>
<td valign="top">

````markdown
```mermaid
pie showData
  "Writing" : 7
  "Styling" : 5
  "Export" : 4
  "Q&A" : 4
```
````

</td>
    </tr>
  </tbody>
</table>

See [Pele's examples](https://pele.run/examples) for the full list of supported diagram types.

> [!NOTE]
>
> - To display the source code, use `mermaid-raw` or `mmd` as the info string.
> - Diagram colors follow the theme's syntax highlighting colors by default. Theme authors can override them with [CSS variables](./theme-authoring.md#mermaid-diagrams).
> - For deterministic output, Marp Core uses Pele's [SVG renderer](https://pele.run/api#render) instead of [DOM mounting](https://pele.run/api#mount).

## Math typesetting

> **Requirements** (At least one):
>
> - **`@marp-team/marp-core/plugins/katex` plugin** and `katex` dependency (`npm install --save katex`)
> - **`@marp-team/marp-core/plugins/mathjax` plugin** and MathJax dependencies (`npm install --save @mathjax/src @mathjax/mathjax-bbm-font-extension @mathjax/mathjax-bboldx-font-extension @mathjax/mathjax-dsfont-font-extension @mathjax/mathjax-mhchem-font-extension`)

Marp Core supports [Pandoc-style math typesetting](https://pandoc.org/MANUAL.html#math), powered by [MathJax](https://www.mathjax.org/) and [KaTeX](https://katex.org/):

<img align="right" width="280" src="./assets/math-typesetting.webp" alt="Math typesetting support" />

```tex
Render inline math such as $ax^2+bx+c$.

$$
f(x) = \int_{-\infty}^\infty
    \hat f(\xi)\,e^{2 \pi i \xi x}
    \,d\xi
$$
```

### Choose a math library

Use the `math` global directive to select the library for the current Markdown document:

```markdown
---
math: katex
---

$$
\begin{align}
x &= 1+1 \tag{1} \\
  &= 2
\end{align}
$$
```

For deterministic rendering, we recommend to declare `math: mathjax` or `math: katex` whenever a document uses math.

> [!NOTE]
>
> - The math library of first registered plugin will be used as the default. In the full build `@marp-team/marp-core/full`, MathJax is the default library.
> - In general, MathJax has better rendering and syntax support, but KaTeX is faster rendering if you had a lot of formulas.
> - See [Math configuration](./configuration.md#math) for the application-side settings. If the application has disabled math, the `math` directive will be ignored.
