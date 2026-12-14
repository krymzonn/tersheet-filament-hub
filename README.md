# Tersheet Filaments · RC2 · Stage 1

Explore how four checkpoints choose experts across 16 articles. Start with the eight Guide Cards, or open [the static gallery](public/filaments/index.html) from a local checkout. Four readers includes 18 complete drafts: seed 42 for each article, plus seed 17 for Electric generator and Intel 4004. Paper pairs includes summaries for all 48 drafts. The [replay notes](public/filaments/README.md) explain the measurements, coverage and sources.

The [Lovable](https://lovable.dev) shell embeds `/filaments/index.html?skin=press-plus`. Keep the complete static tree under `public/filaments/`: the research writeup links directly to `/filaments/filaments/index.html` and `/filaments/filaments/readers.html` with replay parameters. The bundle contains its own fonts, measurements, documents and SHA-256 inventory. It needs no Cloud storage, model calls or keys.

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Use Node.js and Bun for the shell. For the standalone replay, open `public/filaments/index.html` directly in a browser.

```sh
git clone https://github.com/krymzonn/tersheet-filament-hub.git
cd tersheet-filament-hub
bun install --frozen-lockfile
npm run dev
```

To check the production build locally, use the Cloudflare Worker configuration emitted by Nitro. The generic `vite preview` command expects a different server layout.

```sh
npm run build
npx wrangler@4.173.1 dev --local --config .output/server/wrangler.json --ip 127.0.0.1 --port 4174
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
