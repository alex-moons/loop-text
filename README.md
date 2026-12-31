# Loop text

Loop text displays selected note text as a full-screen, continuously scrolling
marquee. It runs locally and does not send text anywhere or modify your notes.

## Use

1. Select up to 1,000 characters in a Markdown editor.
2. Open the command palette and run **Start looping text in note**.
3. Use **Slower** and **Faster** to adjust the reading pace, **Invert colors** to
   switch the display colors, and **Close** to stop.

Default settings start the marquee at 50 words per minute, with a range of 10
to 120 words per minute and 10-word increments. The maximum selection length
defaults to 1,000 characters. These values can be changed in the plugin's
settings; hard limits prevent selections over 10,000 characters or speeds over
1,000 words per minute.

## Development

Requires Node.js 18 or later.

```bash
npm install
npm run dev
npm run build
npm run lint
```

For local testing, install the built `main.js`, `manifest.json`, and `styles.css`
in `<Vault>/.obsidian/plugins/loop-text/`, then reload the plugin in Obsidian.

## Releasing

The GitHub Actions release workflow builds and drafts a release when a version
tag is pushed. For the initial release, push a tag matching the manifest version
without a `v` prefix. For later releases, update the version with
`npm version patch`, `npm version minor`, or `npm version major`, then push the
commit and its tag. Make sure your Git remote points to a repository you own
before pushing tags. Review and publish the draft release with `main.js`,
`manifest.json`, and `styles.css` attached.

Follow the [Obsidian plugin release guidelines](https://docs.obsidian.md/Plugins/Releasing/Plugin+guidelines)
before submitting the plugin to the community catalog.

## Author and license

Created by [Alejandro Hernandez](https://alexmoons.dev). Distributed under the
[0BSD license](./LICENSE).
