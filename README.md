# SVG Create

SVG Create is a local-first, native-SVG vector studio for free drawing, shapes, layers, gradients, and composable SVG filter effects. It is a sister app to Image Compositor and shares its React 19, Vite 8, Cloudflare Workers, and Electron foundation.

## Development

- `npm run dev` — browser development
- `npm run dev:electron` — Vite renderer inside the Electron shell
- `npm run check` — TypeScript and unit tests
- `npm run build` — production web/Cloudflare build
- `npm run build:electron` — packaged macOS app in `release/`
- `npm run deploy:cf` — deploy static assets through the Cloudflare Worker

## Files and storage

The document is autosaved in browser storage. Save creates a standards-compliant `.svg` containing editable SVG Create metadata; reopening that file restores layers and effect settings. Other SVG files import as a safe native-SVG layer. Electron uses native Open, Save, and Save As dialogs. Browser saves use an SVG download.

`wrangler.jsonc` mirrors Image Compositor's assets-worker launch setup and targets `svg.ofsound.net` on the existing `ofsound.net` zone. Change that route before `npm run deploy:cf` if a different hostname is preferred.
