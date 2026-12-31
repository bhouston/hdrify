# HDRify live demo

<p align="center">
  <a href="https://codecov.io/gh/bhouston/hdrify"><img src="https://codecov.io/gh/bhouston/hdrify/branch/main/graph/badge.svg" alt="coverage"></a>
  <a href="https://github.com/bhouston/hdrify/actions/workflows/verify.yml"><img src="https://raw.githubusercontent.com/bhouston/hdrify/verifyscript-badges/verified.svg" title="Repository verification coverage" alt="VerifyScript verified coverage"></a>
</p>

The existing viewer/converter is retained as a static Vite and React app, published with the Docusaurus site at https://hdrify.ben3d.ca/demo/.

It supports drag-and-drop and file selection, sample images, exposure/tone mapping controls, metadata, and EXR/HDR/Ultra HDR/WebP downloads. Files are processed locally using hdrify and hdrify-react. The canvas uses the 2D API.

From the repository root, run `pnpm install`, `pnpm --filter hdrify --filter hdrify-react build`, then `pnpm --filter website dev`. Open http://localhost:3000/hdrify/demo/. `pnpm docs:build` builds the libraries, demo, and documentation together.

`BASE_URL` defaults to `/hdrify/`; set it to `/` consistently for all builds to host at a domain root. GitHub Pages serves the site and live demo from a Pages artifact; no application server is needed.

## Documentation

Full documentation is available [on the HDRify documentation website](https://hdrify.ben3d.ca/docs/). Try the [live demo](https://hdrify.ben3d.ca/demo/) to view and convert images.
