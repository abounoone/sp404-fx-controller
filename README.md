# SP-404 MKII FX Controller

Live, touch-first MIDI control for the Roland SP-404 MKII — with Kaoss-style effect pads, per-effect Ctrl memory, and a frequency-reactive Three.js visual layer.

## Try it

**Live demo:** https://abounoone.github.io/sp404-fx-controller/

**Repository:** https://github.com/abounoone/sp404-fx-controller

Open the demo on a touch device, choose a Bus, press an effect pad, then move your finger inside the pad:

- left/right and up/down drive the pad’s XY controls;
- movement direction and speed drive gesture controls;
- pressure and two-finger distance add extra control data;
- every effect remembers its own Ctrl 1–6 values;
- `AUDIO LINK` connects the visualizer to microphone frequency bands;
- `RANDOMIZE` changes the visual palette and visual preset.

The first-run Guide explains the interaction model. Use the `Guide` button to open it again.

## Hardware

The app uses Web MIDI to send SP-404 MKII control changes. Select the MIDI output in Settings, then enable EFX. Chrome will ask for MIDI access and, when using `AUDIO LINK`, microphone access.

The visualizer also works without a microphone: it falls back to the currently selected effect’s Ctrl values so the interface is testable immediately.

## Development

```sh
npm install
npm run dev
```

Checks and production build:

```sh
npm test
npm run check
npm run build
```

GitHub Pages deployment is handled by `.github/workflows/deploy.yml`. The workflow sets `BASE_PATH` from the repository name so the PWA works from the project subpath.

## Status

This is an experimental performance controller. Test the MIDI mapping with the hardware volume low and verify each effect before using it in a live set.
