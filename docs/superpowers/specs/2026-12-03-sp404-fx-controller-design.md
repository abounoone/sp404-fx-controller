# SP-404 MKII FX Controller — design spec

## Purpose

A free, self-hosted alternative to the paid SPL-44 app (Drum Machine Funk, ~$20),
for live control of the Roland SP-404 MKII's effect buses (BUS 1-4, Input FX)
over USB MIDI. Built from Roland's publicly documented MIDI implementation chart —
no reverse engineering of SPL-44's binary or any proprietary data.

## Platform scope

- **v1 target:** Android (Chrome, USB-OTG cable) and macOS (Chrome/Edge, USB cable).
  Both have native Web MIDI API support.
- **Out of scope for v1:** iOS. Safari/WebKit has no Web MIDI support (open bug
  since 2013). Revisit as a separate sub-project later, via a Capacitor wrapper
  with a native CoreMIDI bridge plugin.

## Architecture

- **SvelteKit + Vite**, static build (`adapter-static`), PWA (manifest + service
  worker for offline-after-first-load).
- **No backend.** All logic client-side. Web MIDI API talks directly to the
  SP-404 MKII over USB.
- **Hosting:** static files on GitHub Pages or Netlify (HTTPS required for Web
  MIDI outside localhost). Installed as a PWA on the Android home screen.
- **State:** Svelte stores hold the current in-app state per channel (effect
  selected, 6 Ctrl values, EFX on/off). This state is the only source of truth —
  the app is a one-way remote. The SP-404 MKII exposes no SysEx query for its
  current parameter state, so the app cannot detect drift if effects are also
  changed from the hardware's own front panel. This is a protocol limitation,
  not a gap to work around.
- **Presets:** snapshots of all 5 channels' state, stored in IndexedDB
  (`idb-keyval`), named, listed, recalled, overwritten, deleted.

## MIDI mapping (from Roland's official SP-404 MKII reference manual, v5.50)

| MIDI channel | Function |
|---|---|
| 1 | BUS 1 |
| 2 | BUS 2 |
| 3 | BUS 3 |
| 4 | BUS 4 |
| 5 | Input FX |

| CC# | Meaning | Range |
|---|---|---|
| 16 | Ctrl 1 (effect parameter) | 0-127 |
| 17 | Ctrl 2 | 0-127 |
| 18 | Ctrl 3 | 0-127 |
| 19 | EFX switch (on/off) | 0-63 off, 64-127 on |
| 80 | Ctrl 4 | 0-127 |
| 81 | Ctrl 5 | 0-127 |
| 82 | Ctrl 6 | 0-127 |
| 83 | EFX number (effect selection) | 0-127, see per-group table below |

Effect selection (CC#83) tables differ by channel group and are hardcoded in
`lib/effects-data.ts`, copied verbatim from the manual:
- BUS 1/2 (channels 1-2): 42 effects (Direct FX1-5, Scatter, Downer, ... DJFX Delay).
- BUS 3/4 (channels 3-4): 40 effects (different list — Isolator, Filter+Drive,
  Resonator, Sync Delay, DJFX Looper, ... DJFX Delay).
- Input FX (channel 5): 17 effects (Auto Pitch, Vocoder, Harmony, Gt Amp Sim, ...).

The device requires MIDI mode B (channels 1-10 addressable) and MIDI control
enabled in its own Setting menu — the Settings screen in-app must tell the user
how to check this on first connect.

## UI

Two modes over the same underlying data (confirmed against real SPL-44
screenshots — Effect Jam and Mixer are two views of the same CC16-18/80-82/83,
not two different functions):

- **Effect Jam:** performance view. Top nav tabs `Bus 1 | Bus 2 | Bus 3 | Bus 4 |
  Input`, mode toggle, settings gear. Below: grid of effect names for the
  channel's group (tap to select, sends CC#83); large touch sliders for the
  active effect's Ctrl parameters (sends CC16-18/80-82 continuously while
  dragging, throttled to ~20ms).
- **Mixer:** precision view. Same top nav. List of effect names (tap to select)
  plus 6 labeled knobs with numeric readout for the active effect's Ctrl
  parameters.

Parameter labels (e.g. "Low Gain", "Low Freq") are **not** in Roland's public
docs — the manual only defines raw "Ctrl 1-6, 0-127" with no per-effect meaning.
v1 ships with generic "Ctrl 1".."Ctrl 6" labels for every effect. The user can
rename them per effect in Settings, sourced by ear/eye from the SP-404 MKII's
own screen (which shows the real parameter name when the matching physical
knob is turned) — this is the only legitimate source of ground truth, not
SPL-44's app. Renames persist in localStorage as an override layer on top of
the bundled defaults.

## Error handling

- Web MIDI unsupported (Safari/iOS) → explicit message: open in Chrome on
  Android or Mac.
- No MIDI access granted / no device found → retry action.
- Device unplugged mid-session → status banner, auto-detect reconnect via
  `navigator.requestMIDIAccess()` port `onstatechange`.

## Testing

- Vitest unit tests for pure logic: effect tables, CC encoding/decoding,
  preset serialization.
- No automated test for the real Web MIDI + hardware path (not mockable
  meaningfully) — manual checklist against the physical SP-404 MKII.

## Out of scope for v1

- iOS support (separate future sub-project, native CoreMIDI bridge).
- Reading/syncing current hardware state back into the app (no protocol
  support).
- CH1/CH2/Pattern volume and crossfader (CC#7/CC#8, DJ-mode controls) —
  confirmed these are unrelated to SPL-44's Effect Jam/Mixer and out of scope
  unless requested separately.
