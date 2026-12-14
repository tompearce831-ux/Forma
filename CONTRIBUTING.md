# Contributing to Forma

Thanks for helping. Forma is a browser figure studio for a clothed adult figure. Pull requests are welcome.

Please keep every change clothed and non-explicit. Outfits stay opaque, and the page does not include nudity.

## Setup

Install [Node.js](https://nodejs.org) (current LTS), then:

```bash
npm install
npm run dev
```

Open the URL Vite prints, usually http://localhost:5173.

## Checks

Before you open a pull request, run:

```bash
npm run validate
npm run build
```

`npm run validate` builds the figure at the default shape, every preset, each outfit and pose, and the slider extremes. It fails if a mesh is empty, non-finite, or missing its clothes.

`npm run build` typechecks with TypeScript and writes `dist/`. Do not commit `node_modules`, `dist`, or other build output.

## How to send a change

1. Fork the repository and create a branch from `main`.
2. Keep the change focused.
3. If you edit `src/figure/assets/`, regenerate `src/figure/bodyData.ts` with `node scripts/prepare-mesh.mjs` and commit the assets and the generated file together. Those assets are CC0 MakeHuman files. Do not replace them with meshes under a different license without saying so.
4. Run the checks above.
5. Open a pull request against `main`. Describe what changed and how you tested it.

## License

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE), except where a file already carries its own license (the CC0 mesh assets and the SIL Open Font License fonts).
