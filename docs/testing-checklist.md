# Manual hardware test checklist

Run through this against a real Roland SP-404 MKII before relying on the app live.

## Setup

- [ ] SP-404 MKII set to MIDI mode B (Settings > MIDI, per the manual) so
      channels 1-10 are addressable.
- [ ] MIDI control enabled in the device's own Setting menu.
- [ ] USB cable connects the device to the phone/Mac running the app.
- [ ] App's Settings screen shows "MIDI: connected" and lists the SP-404 MKII
      as an output.

## Effect Jam

- [ ] Selecting an effect in the grid on Bus 1 changes the effect shown on the
      SP-404 MKII's own screen for BUS 1.
- [ ] Toggling EFX ON/OFF mutes/unmutes that bus's effect audibly.
- [ ] Dragging a slider changes the corresponding parameter on the hardware
      (watch the hardware's screen while dragging).
- [ ] Repeat for Bus 2, Bus 3, Bus 4, and Input — each should only ever affect
      its own bus, not the others.

## Mixer

- [ ] Switching to Mixer for the same bus shows the same effect and the same
      6 knob values as what Effect Jam just set — confirming both views share
      state correctly.
- [ ] Dragging a knob produces the same hardware effect as the equivalent
      slider did in Jam.

## Presets

- [ ] Set up a distinct combination across all 5 channels, save as a preset,
      change everything, recall the preset — the hardware returns to the
      saved combination (verify each bus's effect + values on the hardware
      screen).

## Reconnection

- [ ] Unplug the USB cable while the app is open — Settings shows
      "disconnected" without the page crashing.
- [ ] Plug it back in — status returns to "connected" without reloading the
      page.

## Known limitation to confirm, not fix

- [ ] Turn a knob on the SP-404 MKII's own front panel after setting a value
      from the app — the app's on-screen number does not update (expected;
      the device has no state-query SysEx). Confirm this is acceptable in
      practice during a live set.
