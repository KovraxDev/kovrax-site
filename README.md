# kovrax-site

The kovrax portfolio: four projects shown as working exhibits, with every number computed from git at build time.

- Plan: [`docs/PLAN.md`](docs/PLAN.md)
- Progress: [`PROGRESS.md`](PROGRESS.md)
- Design tokens (the only place colours live): [`src/styles/tokens.css`](src/styles/tokens.css)

## Develop

Node 22+.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static output in dist/
npm run check    # types
```

Static output only. GitHub data is fetched at build time (from M2) with a read-only token kept in Vercel; it never reaches the browser.
