# Forma

Forma is a figure studio that runs in the browser. Shape a clothed adult woman, turn her in 3D, try outfits and poses, and keep the designs on your own computer. Nothing is uploaded.

The body is a CC0 MakeHuman base mesh. Sliders move that surface with smooth, region-weighted falloff, so large values stay rounded. Clothing is built from the same surface, follows the figure, and stays opaque. The page is always clothed.

Forma is a Vite + React + Three.js app. It is open source, and contributions are welcome.

## Features

- **Body sliders.** Height from 4'6" to 7'6" (feet/inches and centimeters), bust, waist, and hips, including hips up to 100 inches. Also shoulders, arm thickness, leg length, weight and softness, belly shape and placement, hip curve, and seat.
- **Thighs.** A dedicated group for upper thigh, inner thigh, outer thigh, thigh gap, knee, calf, overall thigh, and thigh shape (tapered through column).
- **Outfits.** Eight clothed looks: tee and jeans, dress, gym, swimsuit, skirt and top, shorts and tank, long gown, and pajamas. Each look has two clothing colors.
- **Poses.** Stand, hand on hip, walk, and sit.
- **Presets.** Balanced, Petite, Statuesque, Athletic, Hourglass, Soft folds, and Dramatic. Random and Reset start from a known shape.
- **Save and Load.** Designs stay in this browser only (up to 24). They are not sent anywhere.
- **Export PNG.** Download a picture of the current viewport.

You can also set skin tone, hair style, and hair color. Drag to orbit, scroll to zoom, and use Front, 3/4, Side, and Back to reframe. On a small screen, open **Controls** in the top bar if the sliders are hidden.

## Run it

You need [Node.js](https://nodejs.org) (the current LTS is fine).

```bash
npm install
npm run dev
```

Open the local URL Vite prints (usually http://localhost:5173).

```bash
npm run build
```

This typechecks the project and writes a static site to `dist/`. Asset paths are relative, so the folder works on any static host and also in a subfolder. Models and fonts are bundled. Nothing is loaded from a CDN at runtime.

```bash
npm run validate
```

This checks that the body and clothing stay whole at the default shape, every preset, each outfit and pose, and the minimum and maximum slider values.

Preview a production build locally with `npm run preview`.

## Windows

1. Install Node.js LTS from https://nodejs.org if it is not already installed. Accept the defaults, including adding Node to PATH.
2. Open a terminal in this folder and run `npm install`, then `npm run dev`.
3. To use Forma without the source tools, run `npm run build`, open the `dist` folder, and double-click `start.bat`. Leave that window open. The browser should open at http://127.0.0.1:4173.

`start.bat` and `README-WINDOWS.txt` live in `public/` and are copied into `dist/` by the build. The text file is the click-by-click version, including what to do if Windows blocks the script or Node.js is missing. The first launch of `start.bat` may download a small helper and needs an internet connection. Later launches can work offline.

## Credits

The base mesh is MakeHuman hm08, released as [CC0](https://creativecommons.org/publicdomain/zero/1.0/) in September 2020. The copyright holders at that release were Data Collection AB, Joel Palmius, and Jonas Hauquier. The file is `src/figure/assets/base.obj`.

The young-adult female shape uses a MakeHuman morph target from the same project, `src/figure/assets/female-young.target`. Its original copyright was Manuel Bastioni (2014). The copyright was transferred to the MakeHuman team in 2016, and the file was released as CC0 in 2020 by Data Collection AB, Joel Palmius, and Jonas Hauquier.

`src/figure/bodyData.ts` is generated from those two files. Regenerate it with `node scripts/prepare-mesh.mjs` if the assets change. MakeHuman's project page is https://www.makehumancommunity.org.

The interface fonts are both under the [SIL Open Font License 1.1](https://openfontlicense.org), loaded through Fontsource:

- Fraunces, copyright 2020 The Fraunces Project Authors ([undercasetype/Fraunces](https://github.com/undercasetype/Fraunces)), via `@fontsource/fraunces`
- Outfit, copyright 2021 The Outfit Project Authors ([Outfitio/Outfit-Fonts](https://github.com/Outfitio/Outfit-Fonts)), via `@fontsource/outfit`

Three.js, React, and the other npm dependencies keep their own licenses. See `package.json` and `package-lock.json`.

## Contributing

Bug fixes, clearer controls, and new clothed outfits, poses, or presets are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup and the checks to run. Please keep every figure clothed and non-explicit.

## License

Forma is released under the [MIT License](LICENSE). Copyright 2026 the Forma contributors ([tompearce831-ux](https://github.com/tompearce831-ux)).

The MakeHuman mesh assets stay CC0, and the fonts stay under the SIL Open Font License. Those licenses are not changed by the MIT license on the application code.
