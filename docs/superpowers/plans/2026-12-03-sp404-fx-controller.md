# SP-404 MKII FX Controller Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a SvelteKit PWA that controls a Roland SP-404 MKII's effect buses (BUS 1-4, Input FX) over Web MIDI, with Effect Jam (touch sliders) and Mixer (labeled knobs) views over the same CC data, plus presets.

**Architecture:** Client-only SvelteKit app (no backend), Svelte 5 runes for state, Web MIDI API for I/O, IndexedDB (via `idb-keyval`) for presets, `localStorage` for parameter-label overrides. Deployed as static files (`adapter-static`).

**Tech Stack:** SvelteKit + Svelte 5, TypeScript, Vite, Vitest, `idb-keyval`, `fake-indexeddb` (dev/test only), `@vite-pwa/sveltekit`.

**Testing approach (per spec):** Vitest unit tests cover pure logic only — effect tables, MIDI message encoding, label-override merging, preset serialization. Svelte UI components have no automated tests; each is manually verified in the dev server (`npm run dev`) as its own step, same as the spec's testing section states the real MIDI + hardware path isn't meaningfully mockable.

---

### Task 1: Scaffold the SvelteKit project

**Files:**
- Create: entire SvelteKit skeleton under `/Users/kmrkzn/Desktop/sp404-fx-controller` (scaffolder writes these)

This project directory already has a git repo, `.gitignore`, and `docs/` committed (from the design-spec step). Scaffold into it without wiping those.

- [ ] **Step 1: Run the Svelte CLI scaffolder**

```bash
cd /Users/kmrkzn/Desktop/sp404-fx-controller
npx sv create .
```

Answer the prompts:
- Template: **Minimal**
- Add type checking with TypeScript?: **Yes, using TypeScript syntax**
- Add-ons: select **vitest** only (toggle with space, confirm with enter) — skip eslint/prettier/playwright/tailwind for v1.

If `npx sv create .` refuses a non-empty directory, scaffold into a temp folder and merge instead:

```bash
npx sv create /tmp/sp404-scaffold
cp -rn /tmp/sp404-scaffold/. /Users/kmrkzn/Desktop/sp404-fx-controller/
rm -rf /tmp/sp404-scaffold
```

(`cp -rn` skips files that already exist, so `docs/`, `.git`, and `.gitignore` are preserved.)

- [ ] **Step 2: Install dependencies and verify the dev server boots**

```bash
cd /Users/kmrkzn/Desktop/sp404-fx-controller
npm install
npm run dev -- --open=false &
sleep 3
curl -sf http://localhost:5173 > /dev/null && echo "DEV SERVER OK"
kill %1
```

Expected: `DEV SERVER OK` printed, no errors in the earlier output.

- [ ] **Step 3: Run the scaffolded test suite**

```bash
npx vitest run
```

Expected: PASS (the scaffolder's own smoke test, usually `src/demo.spec.ts` or similar).

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: scaffold SvelteKit project"
```

---

### Task 2: Add runtime dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install dependencies**

```bash
npm install idb-keyval
npm install -D fake-indexeddb @sveltejs/adapter-static @vite-pwa/sveltekit
```

- [ ] **Step 2: Verify install**

```bash
npm ls idb-keyval @sveltejs/adapter-static @vite-pwa/sveltekit fake-indexeddb
```

Expected: all four listed with resolved versions, no `UNMET DEPENDENCY` errors.

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add idb-keyval, adapter-static, vite-pwa, fake-indexeddb"
```

---

### Task 3: Ambient Web MIDI types and Vitest setup file

**Files:**
- Create: `src/midi.d.ts`
- Create: `src/vitest-setup.ts`
- Modify: `vite.config.ts`

The TypeScript DOM lib doesn't ship Web MIDI API types. Declare the minimal shape this project actually uses, instead of depending on an external `@types` package of uncertain current name/version.

- [ ] **Step 1: Write the ambient types**

```typescript
// src/midi.d.ts
interface MIDIOutput {
	id: string;
	name: string | null;
	send(data: number[]): void;
}

interface MIDIAccess {
	outputs: Map<string, MIDIOutput>;
	onstatechange: ((event: Event) => void) | null;
}

interface Navigator {
	requestMIDIAccess(): Promise<MIDIAccess>;
}
```

- [ ] **Step 2: Write the Vitest setup file (fake IndexedDB for preset tests)**

```typescript
// src/vitest-setup.ts
import 'fake-indexeddb/auto';
```

- [ ] **Step 3: Wire the setup file into Vitest config**

Open `vite.config.ts`. Inside the `test: { ... }` block the scaffolder generated, add:

```typescript
		setupFiles: ['./src/vitest-setup.ts'],
```

- [ ] **Step 4: Verify the project still type-checks and tests still run**

```bash
npm run check
npx vitest run
```

Expected: both PASS.

- [ ] **Step 5: Commit**

```bash
git add src/midi.d.ts src/vitest-setup.ts vite.config.ts
git commit -m "chore: add Web MIDI ambient types and test IndexedDB polyfill"
```

---

### Task 4: Effects data tables

**Files:**
- Create: `src/lib/effects-data.ts`
- Test: `src/lib/effects-data.test.ts`

Hardcodes Roland's official SP-404 MKII reference manual (v5.50) CC#83 effect tables, verbatim.

- [ ] **Step 1: Write the failing test**

```typescript
// src/lib/effects-data.test.ts
import { describe, expect, it } from 'vitest';
import { CHANNELS, effectsForChannel, groupForChannel } from './effects-data';

describe('effects-data', () => {
	it('has exactly 5 channels, 1 through 5', () => {
		expect(CHANNELS.map((c) => c.channel)).toEqual([1, 2, 3, 4, 5]);
	});

	it('maps channel 1 and 2 to the bus12 group', () => {
		expect(groupForChannel(1)).toBe('bus12');
		expect(groupForChannel(2)).toBe('bus12');
	});

	it('maps channel 3 and 4 to the bus34 group', () => {
		expect(groupForChannel(3)).toBe('bus34');
		expect(groupForChannel(4)).toBe('bus34');
	});

	it('maps channel 5 to the input group', () => {
		expect(groupForChannel(5)).toBe('input');
	});

	it('throws for an out-of-range channel', () => {
		expect(() => groupForChannel(6)).toThrow(RangeError);
	});

	it('bus12 effect list has 43 entries starting with Off, Direct FX1', () => {
		const effects = effectsForChannel(1);
		expect(effects).toHaveLength(43);
		expect(effects[0]).toBe('Off');
		expect(effects[1]).toBe('Direct FX1');
		expect(effects[42]).toBe('DJFX Delay');
	});

	it('bus34 effect list has 41 entries and differs from bus12 at index 8', () => {
		const effects = effectsForChannel(3);
		expect(effects).toHaveLength(41);
		expect(effects[8]).toBe('Isolator');
		expect(effects[40]).toBe('DJFX Delay');
	});

	it('input effect list has 18 entries', () => {
		const effects = effectsForChannel(5);
		expect(effects).toHaveLength(18);
		expect(effects[1]).toBe('Auto Pitch');
		expect(effects[17]).toBe('Compressor');
	});
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run effects-data
```

Expected: FAIL with "Cannot find module './effects-data'" or similar.

- [ ] **Step 3: Write the implementation**

```typescript
// src/lib/effects-data.ts
export type ChannelGroup = 'bus12' | 'bus34' | 'input';

export interface ChannelInfo {
	channel: number;
	group: ChannelGroup;
	label: string;
}

export const CHANNELS: ChannelInfo[] = [
	{ channel: 1, group: 'bus12', label: 'Bus 1' },
	{ channel: 2, group: 'bus12', label: 'Bus 2' },
	{ channel: 3, group: 'bus34', label: 'Bus 3' },
	{ channel: 4, group: 'bus34', label: 'Bus 4' },
	{ channel: 5, group: 'input', label: 'Input' }
];

// CC#83 value -> effect name. Index 0 is always "Off". Source: Roland
// SP-404 MKII reference manual v5.50, "Control change messages and
// corresponding effects".
export const EFFECTS_BUS12: string[] = [
	'Off',
	'Direct FX1',
	'Direct FX2',
	'Direct FX3',
	'Direct FX4',
	'Direct FX5',
	'Scatter',
	'Downer',
	'Ha-Dou',
	'Ko-Da-Ma',
	'Zan-Zou',
	'To-Gu-Ro',
	'SBF',
	'Stopper',
	'Tape Echo',
	'TimeCtrlDly',
	'Super Filter',
	'WrmSaturator',
	'303 VinylSim',
	'404 VinylSim',
	'Cassette Sim',
	'Lo-fi',
	'Reverb',
	'Chorus',
	'JUNO Chorus',
	'Flanger',
	'Phaser',
	'Wah',
	'Slicer',
	'Tremolo/Pan',
	'Chromatic PS',
	'Hyper-Reso',
	'Ring Mod',
	'Crusher',
	'Overdrive',
	'Distortion',
	'Equalizer',
	'Compressor',
	'SX Reverb',
	'SX Delay',
	'Cloud Delay',
	'Back Spin',
	'DJFX Delay'
];

export const EFFECTS_BUS34: string[] = [
	'Off',
	'303 VinylSim',
	'404 VinylSim',
	'Cassette Sim',
	'Lo-fi',
	'Downer',
	'Compressor',
	'Equalizer',
	'Isolator',
	'Super Filter',
	'Filter+Drive',
	'WrmSaturator',
	'Overdrive',
	'Distortion',
	'Crusher',
	'Ring Mod',
	'SBF',
	'Resonator',
	'Hyper-Reso',
	'Chromatic PS',
	'Reverb',
	'Ha-Dou',
	'Zan-Zou',
	'Sync Delay',
	'TimeCtrlDly',
	'Ko-Da-Ma',
	'Tape Echo',
	'Chorus',
	'JUNO Chorus',
	'Flanger',
	'Phaser',
	'Wah',
	'Slicer',
	'Tremolo/Pan',
	'To-Gu-Ro',
	'DJFX Looper',
	'Scatter',
	'SX Reverb',
	'SX Delay',
	'Cloud Delay',
	'DJFX Delay'
];

export const EFFECTS_INPUT: string[] = [
	'Off',
	'Auto Pitch',
	'Vocoder',
	'Harmony',
	'Gt Amp Sim',
	'Chorus',
	'JUNO Chorus',
	'Reverb',
	'TimeCtrlDly',
	'Chromatic PS',
	'Downer',
	'WrmSaturator',
	'303 VinylSim',
	'404 VinylSim',
	'Cassette Sim',
	'Lo-fi',
	'Equalizer',
	'Compressor'
];

export function groupForChannel(channel: number): ChannelGroup {
	const info = CHANNELS.find((c) => c.channel === channel);
	if (!info) {
		throw new RangeError(`channel must be 1-5, got ${channel}`);
	}
	return info.group;
}

export function effectsForGroup(group: ChannelGroup): string[] {
	switch (group) {
		case 'bus12':
			return EFFECTS_BUS12;
		case 'bus34':
			return EFFECTS_BUS34;
		case 'input':
			return EFFECTS_INPUT;
	}
}

export function effectsForChannel(channel: number): string[] {
	return effectsForGroup(groupForChannel(channel));
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run effects-data
```

Expected: PASS, 8 tests.

- [ ] **Step 5: Commit**

```bash
git add src/lib/effects-data.ts src/lib/effects-data.test.ts
git commit -m "feat: add SP-404 MKII effect tables from Roland's MIDI chart"
```

---

### Task 5: MIDI message encoding

**Files:**
- Create: `src/lib/midi.ts`
- Test: `src/lib/midi.test.ts`

Pure CC-encoding helpers plus the `MidiConnection` class that wraps `navigator.requestMIDIAccess`. Only the pure helpers are unit tested — `MidiConnection` needs a real browser + hardware, per the spec's testing section.

- [ ] **Step 1: Write the failing test**

```typescript
// src/lib/midi.test.ts
import { describe, expect, it } from 'vitest';
import { MIDI_CC, buildControlChangeMessage, clampMidiValue, efxSwitchValue } from './midi';

describe('clampMidiValue', () => {
	it('clamps below 0 up to 0', () => {
		expect(clampMidiValue(-5)).toBe(0);
	});

	it('clamps above 127 down to 127', () => {
		expect(clampMidiValue(200)).toBe(127);
	});

	it('rounds fractional values', () => {
		expect(clampMidiValue(63.6)).toBe(64);
	});

	it('passes through in-range integers unchanged', () => {
		expect(clampMidiValue(42)).toBe(42);
	});
});

describe('buildControlChangeMessage', () => {
	it('builds a status byte of 0xB0 for channel 1', () => {
		expect(buildControlChangeMessage(1, MIDI_CC.EFX_SWITCH, 127)).toEqual([0xb0, 19, 127]);
	});

	it('builds a status byte of 0xB2 for channel 3 (BUS 3)', () => {
		expect(buildControlChangeMessage(3, MIDI_CC.CTRL4, 127)).toEqual([0xb2, 80, 127]);
	});

	it('builds a status byte of 0xB3 for channel 4, EFX number 1', () => {
		expect(buildControlChangeMessage(4, MIDI_CC.EFX_NUMBER, 1)).toEqual([0xb3, 83, 1]);
	});

	it('clamps an out-of-range value', () => {
		expect(buildControlChangeMessage(1, MIDI_CC.CTRL1, 999)).toEqual([0xb0, 16, 127]);
	});

	it('throws for channel 0', () => {
		expect(() => buildControlChangeMessage(0, MIDI_CC.CTRL1, 0)).toThrow(RangeError);
	});

	it('throws for channel 17', () => {
		expect(() => buildControlChangeMessage(17, MIDI_CC.CTRL1, 0)).toThrow(RangeError);
	});
});

describe('efxSwitchValue', () => {
	it('returns 127 for on', () => {
		expect(efxSwitchValue(true)).toBe(127);
	});

	it('returns 0 for off', () => {
		expect(efxSwitchValue(false)).toBe(0);
	});
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run midi.test
```

Expected: FAIL, module not found.

- [ ] **Step 3: Write the implementation**

```typescript
// src/lib/midi.ts

// Roland SP-404 MKII reference manual v5.50, MIDI implementation chart.
export const MIDI_CC = {
	CTRL1: 16,
	CTRL2: 17,
	CTRL3: 18,
	EFX_SWITCH: 19,
	CTRL4: 80,
	CTRL5: 81,
	CTRL6: 82,
	EFX_NUMBER: 83
} as const;

export const CTRL_CC_BY_INDEX: readonly number[] = [
	MIDI_CC.CTRL1,
	MIDI_CC.CTRL2,
	MIDI_CC.CTRL3,
	MIDI_CC.CTRL4,
	MIDI_CC.CTRL5,
	MIDI_CC.CTRL6
];

export function clampMidiValue(value: number): number {
	return Math.max(0, Math.min(127, Math.round(value)));
}

export function buildControlChangeMessage(channel: number, cc: number, value: number): number[] {
	if (channel < 1 || channel > 16) {
		throw new RangeError(`channel must be 1-16, got ${channel}`);
	}
	const status = 0xb0 + (channel - 1);
	return [status, cc, clampMidiValue(value)];
}

export function efxSwitchValue(on: boolean): number {
	return on ? 127 : 0;
}

export interface MidiConnectionState {
	status: 'unsupported' | 'disconnected' | 'connected' | 'no-access';
	error: string | null;
}

export interface MidiOutputInfo {
	id: string;
	name: string;
}

export class MidiConnection {
	state: MidiConnectionState = { status: 'disconnected', error: null };
	selectedOutputId: string | null = null;

	private access: MIDIAccess | null = null;

	async connect(): Promise<void> {
		if (!('requestMIDIAccess' in navigator)) {
			this.state = { status: 'unsupported', error: 'Web MIDI API not available in this browser' };
			return;
		}
		try {
			this.access = await navigator.requestMIDIAccess();
			this.refreshState();
			this.access.onstatechange = () => this.refreshState();
		} catch (err) {
			this.state = { status: 'no-access', error: err instanceof Error ? err.message : String(err) };
		}
	}

	private refreshState(): void {
		const outputs = this.listOutputs();
		this.state = { status: outputs.length > 0 ? 'connected' : 'disconnected', error: null };
		if (outputs.length > 0 && !this.selectedOutputId) {
			this.selectedOutputId = outputs[0].id;
		}
	}

	listOutputs(): MidiOutputInfo[] {
		if (!this.access) return [];
		return Array.from(this.access.outputs.values()).map((output) => ({
			id: output.id,
			name: output.name ?? output.id
		}));
	}

	selectOutput(id: string): void {
		this.selectedOutputId = id;
	}

	send(message: number[]): void {
		if (!this.access || !this.selectedOutputId) return;
		const output = this.access.outputs.get(this.selectedOutputId);
		output?.send(message);
	}
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run midi.test
```

Expected: PASS, 12 tests.

- [ ] **Step 5: Commit**

```bash
git add src/lib/midi.ts src/lib/midi.test.ts
git commit -m "feat: add MIDI CC encoding helpers and Web MIDI connection wrapper"
```

---

### Task 6: Parameter label overrides

**Files:**
- Create: `src/lib/param-labels.ts`
- Test: `src/lib/param-labels.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// src/lib/param-labels.test.ts
import { beforeEach, describe, expect, it } from 'vitest';
import {
	DEFAULT_CTRL_LABELS,
	labelsFor,
	loadOverrides,
	saveOverrides,
	setLabelOverride,
	type LabelOverrides
} from './param-labels';

describe('param-labels', () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it('returns the generic defaults when there is no override', () => {
		expect(labelsFor('1', 'Reverb', {})).toEqual(DEFAULT_CTRL_LABELS);
	});

	it('returns an override when one exists for that channel group + effect', () => {
		const overrides: LabelOverrides = {
			'1': { Reverb: ['Time', 'Tone', 'Mix', 'Pre-Delay', 'Density', 'Level'] }
		};
		expect(labelsFor('1', 'Reverb', overrides)).toEqual([
			'Time',
			'Tone',
			'Mix',
			'Pre-Delay',
			'Density',
			'Level'
		]);
	});

	it('falls back to defaults if an override has the wrong length', () => {
		const overrides: LabelOverrides = { '1': { Reverb: ['Time', 'Tone'] } };
		expect(labelsFor('1', 'Reverb', overrides)).toEqual(DEFAULT_CTRL_LABELS);
	});

	it('setLabelOverride adds a new entry without touching other effects', () => {
		const initial: LabelOverrides = { '1': { Delay: ['A', 'B', 'C', 'D', 'E', 'F'] } };
		const next = setLabelOverride(initial, '1', 'Reverb', ['1', '2', '3', '4', '5', '6']);
		expect(next['1'].Delay).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
		expect(next['1'].Reverb).toEqual(['1', '2', '3', '4', '5', '6']);
	});

	it('round-trips through localStorage', () => {
		const overrides: LabelOverrides = { '3': { Equalizer: ['Low Gain', 'Mid Gain', 'High Gain', 'Low Freq', 'Mid Freq', 'High Freq'] } };
		saveOverrides(overrides);
		expect(loadOverrides()).toEqual(overrides);
	});

	it('returns an empty object when localStorage has nothing saved', () => {
		expect(loadOverrides()).toEqual({});
	});

	it('returns an empty object when localStorage has invalid JSON', () => {
		localStorage.setItem('sp404-param-label-overrides', 'not json');
		expect(loadOverrides()).toEqual({});
	});
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run param-labels
```

Expected: FAIL, module not found.

- [ ] **Step 3: Write the implementation**

```typescript
// src/lib/param-labels.ts
export const DEFAULT_CTRL_LABELS = ['Ctrl 1', 'Ctrl 2', 'Ctrl 3', 'Ctrl 4', 'Ctrl 5', 'Ctrl 6'];

export interface LabelOverrides {
	[channelGroup: string]: { [effectName: string]: string[] };
}

const STORAGE_KEY = 'sp404-param-label-overrides';

export function loadOverrides(): LabelOverrides {
	const raw = localStorage.getItem(STORAGE_KEY);
	if (!raw) return {};
	try {
		return JSON.parse(raw) as LabelOverrides;
	} catch {
		return {};
	}
}

export function saveOverrides(overrides: LabelOverrides): void {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
}

export function labelsFor(
	channelKey: string,
	effectName: string,
	overrides: LabelOverrides
): string[] {
	const override = overrides[channelKey]?.[effectName];
	if (override && override.length === 6) return override;
	return DEFAULT_CTRL_LABELS;
}

export function setLabelOverride(
	overrides: LabelOverrides,
	channelKey: string,
	effectName: string,
	labels: string[]
): LabelOverrides {
	return {
		...overrides,
		[channelKey]: { ...(overrides[channelKey] ?? {}), [effectName]: labels }
	};
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run param-labels
```

Expected: PASS, 7 tests.

- [ ] **Step 5: Commit**

```bash
git add src/lib/param-labels.ts src/lib/param-labels.test.ts
git commit -m "feat: add parameter label overrides with localStorage persistence"
```

---

### Task 7: Bus state store

**Files:**
- Create: `src/lib/stores/busState.svelte.ts`
- Test: `src/lib/stores/busState.test.ts`

Svelte 5 runes work in `.svelte.ts` modules outside components, so the store is a plain class using `$state`.

- [ ] **Step 1: Write the failing test**

```typescript
// src/lib/stores/busState.test.ts
import { describe, expect, it } from 'vitest';
import { BusStateStore, initialAllBusState, initialBusState } from './busState.svelte';

describe('initialBusState', () => {
	it('starts with effect 0 (Off), EFX off, and all ctrl values at 0', () => {
		expect(initialBusState()).toEqual({
			effectIndex: 0,
			efxOn: false,
			ctrl: [0, 0, 0, 0, 0, 0]
		});
	});
});

describe('initialAllBusState', () => {
	it('creates independent state objects for channels 1 through 5', () => {
		const all = initialAllBusState();
		expect(Object.keys(all).map(Number).sort()).toEqual([1, 2, 3, 4, 5]);
		all[1].ctrl[0] = 99;
		expect(all[2].ctrl[0]).toBe(0);
	});
});

describe('BusStateStore', () => {
	it('updateCtrl changes only the targeted channel and ctrl index', () => {
		const store = new BusStateStore();
		store.updateCtrl(1, 2, 64);
		expect(store.get(1).ctrl).toEqual([0, 0, 64, 0, 0, 0]);
		expect(store.get(2).ctrl).toEqual([0, 0, 0, 0, 0, 0]);
	});

	it('updateEffect changes the effect index for that channel', () => {
		const store = new BusStateStore();
		store.updateEffect(3, 20);
		expect(store.get(3).effectIndex).toBe(20);
	});

	it('updateEfxOn changes the on/off flag for that channel', () => {
		const store = new BusStateStore();
		store.updateEfxOn(5, true);
		expect(store.get(5).efxOn).toBe(true);
	});

	it('setAll replaces the whole state and getAll reflects it', () => {
		const store = new BusStateStore();
		const next = initialAllBusState();
		next[1].effectIndex = 7;
		store.setAll(next);
		expect(store.getAll()[1].effectIndex).toBe(7);
	});

	it('setAll deep-clones so later external mutation does not leak in', () => {
		const store = new BusStateStore();
		const next = initialAllBusState();
		store.setAll(next);
		next[1].effectIndex = 99;
		expect(store.get(1).effectIndex).toBe(0);
	});
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run busState
```

Expected: FAIL, module not found.

- [ ] **Step 3: Write the implementation**

```typescript
// src/lib/stores/busState.svelte.ts
export interface BusState {
	effectIndex: number;
	efxOn: boolean;
	ctrl: [number, number, number, number, number, number];
}

export function initialBusState(): BusState {
	return { effectIndex: 0, efxOn: false, ctrl: [0, 0, 0, 0, 0, 0] };
}

export function initialAllBusState(): Record<number, BusState> {
	const state: Record<number, BusState> = {};
	for (const channel of [1, 2, 3, 4, 5]) {
		state[channel] = initialBusState();
	}
	return state;
}

export class BusStateStore {
	private channels = $state<Record<number, BusState>>(initialAllBusState());

	get(channel: number): BusState {
		return this.channels[channel];
	}

	getAll(): Record<number, BusState> {
		return this.channels;
	}

	setAll(next: Record<number, BusState>): void {
		this.channels = structuredClone(next);
	}

	updateCtrl(channel: number, ctrlIndex: number, value: number): void {
		const ctrl = [...this.channels[channel].ctrl] as BusState['ctrl'];
		ctrl[ctrlIndex] = value;
		this.channels = { ...this.channels, [channel]: { ...this.channels[channel], ctrl } };
	}

	updateEffect(channel: number, effectIndex: number): void {
		this.channels = {
			...this.channels,
			[channel]: { ...this.channels[channel], effectIndex }
		};
	}

	updateEfxOn(channel: number, efxOn: boolean): void {
		this.channels = { ...this.channels, [channel]: { ...this.channels[channel], efxOn } };
	}
}

export function createBusStateStore(): BusStateStore {
	return new BusStateStore();
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run busState
```

Expected: PASS, 7 tests.

- [ ] **Step 5: Commit**

```bash
git add src/lib/stores/busState.svelte.ts src/lib/stores/busState.test.ts
git commit -m "feat: add bus state store for the 5 MIDI channels"
```

---

### Task 8: Presets

**Files:**
- Create: `src/lib/presets.ts`
- Test: `src/lib/presets.test.ts`

Uses `idb-keyval` against the `fake-indexeddb` polyfill wired in Task 3.

- [ ] **Step 1: Write the failing test**

```typescript
// src/lib/presets.test.ts
import { beforeEach, describe, expect, it } from 'vitest';
import { clear } from 'idb-keyval';
import { initialAllBusState } from './stores/busState.svelte';
import { deletePreset, listPresets, loadPresetChannels, savePreset, serializePreset } from './presets';

describe('serializePreset', () => {
	it('generates an id, a name, a timestamp, and a deep clone of the channels', () => {
		const channels = initialAllBusState();
		const preset = serializePreset('Live set A', channels);
		expect(preset.name).toBe('Live set A');
		expect(typeof preset.id).toBe('string');
		expect(preset.id.length).toBeGreaterThan(0);
		expect(typeof preset.createdAt).toBe('number');
		expect(preset.channels).toEqual(channels);
		expect(preset.channels).not.toBe(channels);
	});
});

describe('preset storage', () => {
	beforeEach(async () => {
		await clear();
	});

	it('savePreset then listPresets returns it, newest first', async () => {
		const channels = initialAllBusState();
		await savePreset('First', channels);
		await new Promise((resolve) => setTimeout(resolve, 2));
		await savePreset('Second', channels);

		const presets = await listPresets();
		expect(presets.map((p) => p.name)).toEqual(['Second', 'First']);
	});

	it('loadPresetChannels returns the saved channel state', async () => {
		const channels = initialAllBusState();
		channels[2].effectIndex = 15;
		const saved = await savePreset('Custom', channels);

		const loaded = await loadPresetChannels(saved.id);
		expect(loaded?.[2].effectIndex).toBe(15);
	});

	it('loadPresetChannels returns null for an unknown id', async () => {
		expect(await loadPresetChannels('does-not-exist')).toBeNull();
	});

	it('deletePreset removes it from listPresets', async () => {
		const channels = initialAllBusState();
		const saved = await savePreset('ToDelete', channels);
		await deletePreset(saved.id);
		const presets = await listPresets();
		expect(presets.find((p) => p.id === saved.id)).toBeUndefined();
	});
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run presets
```

Expected: FAIL, module not found.

- [ ] **Step 3: Write the implementation**

```typescript
// src/lib/presets.ts
import { del, get, keys, set } from 'idb-keyval';
import type { BusState } from './stores/busState.svelte';

export interface Preset {
	id: string;
	name: string;
	createdAt: number;
	channels: Record<number, BusState>;
}

const KEY_PREFIX = 'sp404-preset:';

export function serializePreset(name: string, channels: Record<number, BusState>): Preset {
	return {
		id: crypto.randomUUID(),
		name,
		createdAt: Date.now(),
		channels: structuredClone(channels)
	};
}

export async function savePreset(
	name: string,
	channels: Record<number, BusState>
): Promise<Preset> {
	const preset = serializePreset(name, channels);
	await set(KEY_PREFIX + preset.id, preset);
	return preset;
}

export async function listPresets(): Promise<Preset[]> {
	const allKeys = await keys();
	const presetKeys = allKeys.filter(
		(k): k is string => typeof k === 'string' && k.startsWith(KEY_PREFIX)
	);
	const presets = await Promise.all(presetKeys.map((k) => get<Preset>(k)));
	return presets
		.filter((p): p is Preset => p !== undefined)
		.sort((a, b) => b.createdAt - a.createdAt);
}

export async function loadPresetChannels(id: string): Promise<Record<number, BusState> | null> {
	const preset = await get<Preset>(KEY_PREFIX + id);
	return preset ? preset.channels : null;
}

export async function deletePreset(id: string): Promise<void> {
	await del(KEY_PREFIX + id);
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run presets
```

Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add src/lib/presets.ts src/lib/presets.test.ts
git commit -m "feat: add preset save/recall/delete backed by IndexedDB"
```

---

### Task 9: SPA + static adapter configuration

**Files:**
- Modify: `svelte.config.js`
- Create: `src/routes/+layout.ts`
- Create: `static/.nojekyll`

This is a pure client app — Web MIDI and IndexedDB only exist in the browser, so server rendering must be off and the adapter must emit static files with a SPA fallback.

- [ ] **Step 1: Switch the adapter**

Replace the contents of `svelte.config.js`:

```javascript
// svelte.config.js
import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter({
			pages: 'build',
			assets: 'build',
			fallback: 'index.html'
		}),
		paths: {
			base: process.env.BASE_PATH ?? ''
		}
	}
};

export default config;
```

- [ ] **Step 2: Disable server-side rendering**

```typescript
// src/routes/+layout.ts
export const ssr = false;
```

- [ ] **Step 3: Prevent GitHub Pages from stripping the `_app` folder**

```bash
touch /Users/kmrkzn/Desktop/sp404-fx-controller/static/.nojekyll
```

- [ ] **Step 4: Verify a production build works**

```bash
npm run build
test -f build/index.html && echo "BUILD OK"
```

Expected: `BUILD OK` printed, no build errors.

- [ ] **Step 5: Commit**

```bash
git add svelte.config.js src/routes/+layout.ts static/.nojekyll
git commit -m "chore: configure static adapter for SPA deployment"
```

---

### Task 10: Slider component (Effect Jam view)

**Files:**
- Create: `src/lib/components/Slider.svelte`

No automated test (Svelte UI, per the spec's testing scope) — verified visually in Task 17's dev-server check.

- [ ] **Step 1: Write the component**

```svelte
<!-- src/lib/components/Slider.svelte -->
<script lang="ts">
	let {
		label,
		value,
		onchange
	}: {
		label: string;
		value: number;
		onchange: (value: number) => void;
	} = $props();
</script>

<div class="slider">
	<span class="slider-label">{label}</span>
	<input
		type="range"
		min="0"
		max="127"
		{value}
		oninput={(e) => onchange(Number((e.target as HTMLInputElement).value))}
	/>
	<span class="slider-value">{value}</span>
</div>

<style>
	.slider {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
	}
	input[type='range'] {
		writing-mode: vertical-lr;
		direction: rtl;
		width: 36px;
		height: 160px;
		accent-color: #ffb74d;
	}
	.slider-label {
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: #ccc;
	}
	.slider-value {
		font-size: 0.75rem;
		font-variant-numeric: tabular-nums;
		color: #888;
	}
</style>
```

- [ ] **Step 2: Type-check**

```bash
npm run check
```

Expected: PASS, no errors referencing `Slider.svelte`.

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/Slider.svelte
git commit -m "feat: add Slider component for Effect Jam view"
```

---

### Task 11: Knob component (Mixer view)

**Files:**
- Create: `src/lib/components/Knob.svelte`

- [ ] **Step 1: Write the component**

```svelte
<!-- src/lib/components/Knob.svelte -->
<script lang="ts">
	let {
		label,
		value,
		onchange
	}: {
		label: string;
		value: number;
		onchange: (value: number) => void;
	} = $props();

	let dragging = $state(false);
	let startY = 0;
	let startValue = 0;

	function angleFor(v: number): number {
		return -135 + (v / 127) * 270;
	}

	function onPointerDown(e: PointerEvent) {
		dragging = true;
		startY = e.clientY;
		startValue = value;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}

	function onPointerMove(e: PointerEvent) {
		if (!dragging) return;
		const delta = startY - e.clientY;
		const next = Math.max(0, Math.min(127, Math.round(startValue + delta)));
		onchange(next);
	}

	function onPointerUp() {
		dragging = false;
	}
</script>

<div class="knob">
	<div
		class="knob-dial"
		role="slider"
		tabindex="0"
		aria-valuemin={0}
		aria-valuemax={127}
		aria-valuenow={value}
		aria-label={label}
		onpointerdown={onPointerDown}
		onpointermove={onPointerMove}
		onpointerup={onPointerUp}
	>
		<div class="knob-pointer" style={`transform: rotate(${angleFor(value)}deg)`}></div>
	</div>
	<span class="knob-label">{label}</span>
	<span class="knob-value">{value}</span>
</div>

<style>
	.knob {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		user-select: none;
	}
	.knob-dial {
		width: 56px;
		height: 56px;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 35%, #2a2a2a, #111);
		border: 1px solid #444;
		position: relative;
		touch-action: none;
		cursor: ns-resize;
	}
	.knob-pointer {
		position: absolute;
		top: 4px;
		left: 50%;
		width: 2px;
		height: 22px;
		background: #e879f9;
		transform-origin: 50% 24px;
		margin-left: -1px;
	}
	.knob-label {
		font-size: 0.65rem;
		text-transform: uppercase;
		letter-spacing: 0.03em;
		color: #ccc;
		text-align: center;
	}
	.knob-value {
		font-size: 0.75rem;
		font-variant-numeric: tabular-nums;
		color: #888;
	}
</style>
```

- [ ] **Step 2: Type-check**

```bash
npm run check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/Knob.svelte
git commit -m "feat: add Knob component for Mixer view"
```

---

### Task 12: BusTabs component

**Files:**
- Create: `src/lib/components/BusTabs.svelte`

- [ ] **Step 1: Write the component**

```svelte
<!-- src/lib/components/BusTabs.svelte -->
<script lang="ts">
	import { CHANNELS } from '#lib/effects-data.ts';

	let {
		activeChannel,
		mode,
		onselectchannel,
		ontogglemode,
		onopensettings
	}: {
		activeChannel: number;
		mode: 'jam' | 'mixer';
		onselectchannel: (channel: number) => void;
		ontogglemode: () => void;
		onopensettings: () => void;
	} = $props();
</script>

<header class="bus-tabs">
	<nav>
		{#each CHANNELS as ch (ch.channel)}
			<button class:active={ch.channel === activeChannel} onclick={() => onselectchannel(ch.channel)}>
				{ch.label}
			</button>
		{/each}
	</nav>
	<div class="actions">
		<button class="mode-toggle" onclick={ontogglemode}>
			{mode === 'jam' ? 'Effect Jam' : 'Mixer'}
		</button>
		<button class="settings" onclick={onopensettings} aria-label="Settings">⚙</button>
	</div>
</header>

<style>
	.bus-tabs {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 8px 12px;
		background: #111;
		color: #eee;
		position: sticky;
		top: 0;
		z-index: 10;
	}
	nav {
		display: flex;
		gap: 8px;
		overflow-x: auto;
	}
	nav button {
		background: none;
		border: none;
		color: #aaa;
		font-size: 1rem;
		padding: 6px 10px;
		border-radius: 8px;
		white-space: nowrap;
	}
	nav button.active {
		background: #333;
		color: #fff;
	}
	.actions {
		display: flex;
		gap: 8px;
		align-items: center;
	}
	.mode-toggle {
		background: #333;
		color: #fff;
		border: none;
		border-radius: 16px;
		padding: 6px 14px;
	}
	.settings {
		background: none;
		border: none;
		color: #ccc;
		font-size: 1.2rem;
	}
</style>
```

- [ ] **Step 2: Type-check**

```bash
npm run check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/BusTabs.svelte
git commit -m "feat: add BusTabs header component"
```

---

### Task 13: EffectJamView component

**Files:**
- Create: `src/lib/components/EffectJamView.svelte`

- [ ] **Step 1: Write the component**

```svelte
<!-- src/lib/components/EffectJamView.svelte -->
<script lang="ts">
	import type { BusState } from '#lib/stores/busState.svelte.ts';
	import { effectsForChannel } from '#lib/effects-data.ts';
	import { labelsFor, type LabelOverrides } from '#lib/param-labels.ts';
	import Slider from './Slider.svelte';

	let {
		channel,
		state,
		labelOverrides,
		onselecteffect,
		ontoggleefx,
		onctrlchange
	}: {
		channel: number;
		state: BusState;
		labelOverrides: LabelOverrides;
		onselecteffect: (index: number) => void;
		ontoggleefx: () => void;
		onctrlchange: (ctrlIndex: number, value: number) => void;
	} = $props();

	let effects = $derived(effectsForChannel(channel));
	let effectName = $derived(effects[state.effectIndex] ?? 'Off');
	let labels = $derived(labelsFor(String(channel), effectName, labelOverrides));
</script>

<div class="jam-view">
	<div class="effect-grid">
		{#each effects as name, index (index)}
			<button
				class:selected={index === state.effectIndex}
				aria-pressed={index === state.effectIndex}
				onclick={() => onselecteffect(index)}
			>
				{name}
			</button>
		{/each}
	</div>

	<button class="efx-switch" class:on={state.efxOn} aria-pressed={state.efxOn} onclick={ontoggleefx}>
		EFX {state.efxOn ? 'ON' : 'OFF'}
	</button>

	<div class="sliders">
		{#each labels as label, i (i)}
			<Slider {label} value={state.ctrl[i]} onchange={(v) => onctrlchange(i, v)} />
		{/each}
	</div>
</div>

<style>
	.jam-view {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 12px;
	}
	.effect-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 6px;
		max-height: 40vh;
		overflow-y: auto;
	}
	.effect-grid button {
		background: #1a1a1a;
		color: #ccc;
		border: 1px solid #333;
		border-radius: 8px;
		padding: 10px 4px;
		font-size: 0.8rem;
	}
	.effect-grid button.selected {
		background: #3a2a1a;
		color: #ffb74d;
		border-color: #ffb74d;
	}
	.efx-switch {
		align-self: flex-start;
		background: #222;
		color: #888;
		border: 1px solid #444;
		border-radius: 20px;
		padding: 8px 16px;
	}
	.efx-switch.on {
		background: #1b3a1b;
		color: #7cfc00;
		border-color: #7cfc00;
	}
	.sliders {
		display: flex;
		gap: 12px;
		justify-content: center;
		flex-wrap: wrap;
	}
</style>
```

- [ ] **Step 2: Type-check**

```bash
npm run check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/EffectJamView.svelte
git commit -m "feat: add EffectJamView component"
```

---

### Task 14: MixerView component

**Files:**
- Create: `src/lib/components/MixerView.svelte`

- [ ] **Step 1: Write the component**

```svelte
<!-- src/lib/components/MixerView.svelte -->
<script lang="ts">
	import type { BusState } from '#lib/stores/busState.svelte.ts';
	import { effectsForChannel } from '#lib/effects-data.ts';
	import { labelsFor, type LabelOverrides } from '#lib/param-labels.ts';
	import Knob from './Knob.svelte';

	let {
		channel,
		state,
		labelOverrides,
		onselecteffect,
		onctrlchange
	}: {
		channel: number;
		state: BusState;
		labelOverrides: LabelOverrides;
		onselecteffect: (index: number) => void;
		onctrlchange: (ctrlIndex: number, value: number) => void;
	} = $props();

	let effects = $derived(effectsForChannel(channel));
	let effectName = $derived(effects[state.effectIndex] ?? 'Off');
	let labels = $derived(labelsFor(String(channel), effectName, labelOverrides));
</script>

<div class="mixer-view">
	<ul class="effect-list">
		{#each effects as name, index (index)}
			<li>
				<button
					class:selected={index === state.effectIndex}
					aria-pressed={index === state.effectIndex}
					onclick={() => onselecteffect(index)}
				>
					{name}
				</button>
			</li>
		{/each}
	</ul>

	<div class="knob-grid">
		{#each labels as label, i (i)}
			<Knob {label} value={state.ctrl[i]} onchange={(v) => onctrlchange(i, v)} />
		{/each}
	</div>
</div>

<style>
	.mixer-view {
		display: flex;
		gap: 16px;
		padding: 12px;
	}
	.effect-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 4px;
		max-height: 60vh;
		overflow-y: auto;
		flex: 1;
	}
	.effect-list button {
		width: 100%;
		text-align: left;
		background: #1a1a1a;
		color: #ccc;
		border: 1px solid #333;
		border-radius: 6px;
		padding: 8px;
	}
	.effect-list button.selected {
		background: #3a1a3a;
		color: #e879f9;
		border-color: #e879f9;
	}
	.knob-grid {
		flex: 1;
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 16px;
		align-content: start;
	}
</style>
```

- [ ] **Step 2: Type-check**

```bash
npm run check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/MixerView.svelte
git commit -m "feat: add MixerView component"
```

---

### Task 15: PresetsPanel component

**Files:**
- Create: `src/lib/components/PresetsPanel.svelte`

- [ ] **Step 1: Write the component**

```svelte
<!-- src/lib/components/PresetsPanel.svelte -->
<script lang="ts">
	import type { Preset } from '#lib/presets.ts';

	let {
		presets,
		oncreate,
		onrecall,
		ondelete,
		onclose
	}: {
		presets: Preset[];
		oncreate: (name: string) => void;
		onrecall: (id: string) => void;
		ondelete: (id: string) => void;
		onclose: () => void;
	} = $props();

	let newName = $state('');

	function handleCreate() {
		const name = newName.trim();
		if (!name) return;
		oncreate(name);
		newName = '';
	}
</script>

<div class="presets-panel">
	<header>
		<h2>Presets</h2>
		<button onclick={onclose}>Close</button>
	</header>

	<div class="new-preset">
		<input placeholder="Preset name" bind:value={newName} />
		<button onclick={handleCreate}>Save current</button>
	</div>

	<ul>
		{#each presets as preset (preset.id)}
			<li>
				<span>{preset.name}</span>
				<div class="row-actions">
					<button onclick={() => onrecall(preset.id)}>Recall</button>
					<button onclick={() => ondelete(preset.id)}>Delete</button>
				</div>
			</li>
		{/each}
	</ul>
</div>

<style>
	.presets-panel {
		position: fixed;
		inset: 0;
		background: #0c0c0c;
		color: #eee;
		padding: 16px;
		overflow-y: auto;
		z-index: 20;
	}
	header {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.new-preset {
		display: flex;
		gap: 8px;
		margin: 12px 0;
	}
	.new-preset input {
		flex: 1;
		padding: 8px;
		background: #1a1a1a;
		border: 1px solid #333;
		color: #eee;
		border-radius: 6px;
	}
	ul {
		list-style: none;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		background: #1a1a1a;
		border: 1px solid #333;
		border-radius: 6px;
		padding: 8px 12px;
	}
	.row-actions {
		display: flex;
		gap: 8px;
	}
</style>
```

- [ ] **Step 2: Type-check**

```bash
npm run check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/PresetsPanel.svelte
git commit -m "feat: add PresetsPanel component"
```

---

### Task 16: SettingsView component

**Files:**
- Create: `src/lib/components/SettingsView.svelte`

Includes the MIDI output picker and the per-effect Ctrl-label renaming UI described in the spec.

- [ ] **Step 1: Write the component**

```svelte
<!-- src/lib/components/SettingsView.svelte -->
<script lang="ts">
	import type { MidiConnectionState, MidiOutputInfo } from '#lib/midi.ts';

	let {
		connection,
		outputs,
		selectedOutputId,
		currentChannel,
		currentEffectName,
		currentLabels,
		onselectoutput,
		onretry,
		onsavelabels,
		onclose
	}: {
		connection: MidiConnectionState;
		outputs: MidiOutputInfo[];
		selectedOutputId: string | null;
		currentChannel: number;
		currentEffectName: string;
		currentLabels: string[];
		onselectoutput: (id: string) => void;
		onretry: () => void;
		onsavelabels: (labels: string[]) => void;
		onclose: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let editableLabels = $state<string[]>([...currentLabels]);

	function updateLabel(index: number, value: string) {
		editableLabels = editableLabels.map((l, i) => (i === index ? value : l));
	}

	function handleSaveLabels() {
		onsavelabels(editableLabels);
	}
</script>

<div class="settings-view">
	<header>
		<h2>Settings</h2>
		<button onclick={onclose}>Close</button>
	</header>

	<section>
		<p class="status" class:ok={connection.status === 'connected'}>
			MIDI: {connection.status}
			{#if connection.error}
				— {connection.error}
			{/if}
		</p>
		<button onclick={onretry}>Retry MIDI access</button>
	</section>

	<section>
		<h3>Output device</h3>
		{#if outputs.length === 0}
			<p>No MIDI outputs found. Connect the SP-404 MKII via USB and press Retry.</p>
		{:else}
			<ul>
				{#each outputs as output (output.id)}
					<li>
						<label>
							<input
								type="radio"
								name="midi-output"
								checked={output.id === selectedOutputId}
								onchange={() => onselectoutput(output.id)}
							/>
							{output.name}
						</label>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section>
		<h3>Rename Ctrl labels — {currentEffectName} (channel {currentChannel})</h3>
		<p class="hint">
			Turn the matching physical knob on the SP-404 MKII and read the real parameter name off its
			screen, then type it here.
		</p>
		<div class="label-editor">
			{#each editableLabels as label, i (i)}
				<input value={label} oninput={(e) => updateLabel(i, (e.target as HTMLInputElement).value)} />
			{/each}
		</div>
		<button onclick={handleSaveLabels}>Save labels</button>
	</section>
</div>

<style>
	.settings-view {
		position: fixed;
		inset: 0;
		background: #0c0c0c;
		color: #eee;
		padding: 16px;
		overflow-y: auto;
		z-index: 20;
	}
	header {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.status {
		padding: 8px 12px;
		border-radius: 6px;
		background: #3a1a1a;
		color: #ff8a80;
	}
	.status.ok {
		background: #1a3a1a;
		color: #7cfc00;
	}
	ul {
		list-style: none;
		padding: 0;
	}
	li {
		padding: 6px 0;
	}
	.hint {
		font-size: 0.8rem;
		color: #999;
	}
	.label-editor {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 8px;
		margin: 8px 0;
	}
	.label-editor input {
		padding: 6px;
		background: #1a1a1a;
		border: 1px solid #333;
		color: #eee;
		border-radius: 6px;
	}
</style>
```

- [ ] **Step 2: Type-check**

```bash
npm run check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/SettingsView.svelte
git commit -m "feat: add SettingsView component with MIDI picker and label editor"
```

---

### Task 17: Wire everything into the root page

**Files:**
- Modify: `src/routes/+page.svelte`

- [ ] **Step 1: Replace the scaffolded page with the full app**

```svelte
<!-- src/routes/+page.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import BusTabs from '#lib/components/BusTabs.svelte';
	import EffectJamView from '#lib/components/EffectJamView.svelte';
	import MixerView from '#lib/components/MixerView.svelte';
	import PresetsPanel from '#lib/components/PresetsPanel.svelte';
	import SettingsView from '#lib/components/SettingsView.svelte';
	import { createBusStateStore } from '#lib/stores/busState.svelte.ts';
	import { CTRL_CC_BY_INDEX, MIDI_CC, MidiConnection, buildControlChangeMessage, efxSwitchValue } from '#lib/midi.ts';
	import { effectsForChannel } from '#lib/effects-data.ts';
	import {
		loadOverrides,
		saveOverrides,
		setLabelOverride,
		labelsFor,
		type LabelOverrides
	} from '#lib/param-labels.ts';
	import { deletePreset, listPresets, loadPresetChannels, savePreset, type Preset } from '#lib/presets.ts';

	const busState = createBusStateStore();
	const midi = new MidiConnection();

	let activeChannel = $state(1);
	let mode = $state<'jam' | 'mixer'>('jam');
	let showPresets = $state(false);
	let showSettings = $state(false);
	let overrides = $state<LabelOverrides>({});
	let presets = $state<Preset[]>([]);
	let outputs = $state(midi.listOutputs());
	let connection = $state(midi.state);

	onMount(async () => {
		overrides = loadOverrides();
		presets = await listPresets();
		await midi.connect();
		connection = midi.state;
		outputs = midi.listOutputs();
	});

	function currentEffectName(channel: number) {
		const effects = effectsForChannel(channel);
		return effects[busState.get(channel).effectIndex] ?? 'Off';
	}

	function handleCtrlChange(ctrlIndex: number, value: number) {
		busState.updateCtrl(activeChannel, ctrlIndex, value);
		midi.send(buildControlChangeMessage(activeChannel, CTRL_CC_BY_INDEX[ctrlIndex], value));
	}

	function handleSelectEffect(index: number) {
		busState.updateEffect(activeChannel, index);
		midi.send(buildControlChangeMessage(activeChannel, MIDI_CC.EFX_NUMBER, index));
	}

	function handleToggleEfx() {
		const next = !busState.get(activeChannel).efxOn;
		busState.updateEfxOn(activeChannel, next);
		midi.send(buildControlChangeMessage(activeChannel, MIDI_CC.EFX_SWITCH, efxSwitchValue(next)));
	}

	function handleSaveLabels(labels: string[]) {
		overrides = setLabelOverride(overrides, String(activeChannel), currentEffectName(activeChannel), labels);
		saveOverrides(overrides);
	}

	async function handleCreatePreset(name: string) {
		await savePreset(name, busState.getAll());
		presets = await listPresets();
	}

	async function handleRecallPreset(id: string) {
		const channels = await loadPresetChannels(id);
		if (channels) busState.setAll(channels);
	}

	async function handleDeletePreset(id: string) {
		await deletePreset(id);
		presets = await listPresets();
	}

	async function handleRetryMidi() {
		await midi.connect();
		connection = midi.state;
		outputs = midi.listOutputs();
	}
</script>

<BusTabs
	{activeChannel}
	{mode}
	onselectchannel={(ch) => (activeChannel = ch)}
	ontogglemode={() => (mode = mode === 'jam' ? 'mixer' : 'jam')}
	onopensettings={() => (showSettings = true)}
/>

{#if mode === 'jam'}
	<EffectJamView
		channel={activeChannel}
		state={busState.get(activeChannel)}
		labelOverrides={overrides}
		onselecteffect={handleSelectEffect}
		ontoggleefx={handleToggleEfx}
		onctrlchange={handleCtrlChange}
	/>
{:else}
	<MixerView
		channel={activeChannel}
		state={busState.get(activeChannel)}
		labelOverrides={overrides}
		onselecteffect={handleSelectEffect}
		onctrlchange={handleCtrlChange}
	/>
{/if}

<button class="presets-fab" onclick={() => (showPresets = true)}>Presets</button>

{#if showPresets}
	<PresetsPanel
		{presets}
		oncreate={handleCreatePreset}
		onrecall={handleRecallPreset}
		ondelete={handleDeletePreset}
		onclose={() => (showPresets = false)}
	/>
{/if}

{#if showSettings}
	<SettingsView
		{connection}
		{outputs}
		selectedOutputId={midi.selectedOutputId}
		currentChannel={activeChannel}
		currentEffectName={currentEffectName(activeChannel)}
		currentLabels={labelsFor(String(activeChannel), currentEffectName(activeChannel), overrides)}
		onselectoutput={(id) => midi.selectOutput(id)}
		onretry={handleRetryMidi}
		onsavelabels={handleSaveLabels}
		onclose={() => (showSettings = false)}
	/>
{/if}

<style>
	:global(body) {
		margin: 0;
		background: #0c0c0c;
		color: #eee;
		font-family:
			system-ui,
			-apple-system,
			sans-serif;
	}
	.presets-fab {
		position: fixed;
		bottom: 16px;
		right: 16px;
		background: #333;
		color: #fff;
		border: none;
		border-radius: 24px;
		padding: 10px 20px;
		z-index: 15;
	}
</style>
```

- [ ] **Step 2: Type-check**

```bash
npm run check
```

Expected: PASS.

- [ ] **Step 3: Run the full test suite**

```bash
npx vitest run
```

Expected: PASS, all suites from Tasks 4-8.

- [ ] **Step 4: Manually verify in the browser**

```bash
npm run dev
```

Open the printed `localhost` URL in Chrome. Without a device connected, confirm:
- The 5 bus tabs and the Jam/Mixer toggle render.
- Clicking an effect in the grid (Jam) highlights it.
- Switching to Mixer shows the effect list + 6 knobs, and dragging a knob vertically changes its number.
- Opening Settings shows "MIDI: no-access" or "disconnected" (no device plugged in) without throwing a console error.
- Opening Presets, saving one, and recalling it updates the on-screen state.

Stop the dev server (Ctrl-C) once confirmed.

- [ ] **Step 5: Commit**

```bash
git add src/routes/+page.svelte
git commit -m "feat: wire BusTabs, Jam/Mixer views, presets and settings into the root page"
```

---

### Task 18: PWA manifest, icons, and service worker

**Files:**
- Create: `static/icon.svg`
- Create: `scripts/generate-icons.mjs`
- Modify: `vite.config.ts`
- Modify: `src/app.html`

- [ ] **Step 1: Write a source SVG icon**

```xml
<!-- static/icon.svg -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="#0c0c0c"/>
  <circle cx="256" cy="200" r="104" fill="none" stroke="#ffb74d" stroke-width="18"/>
  <circle cx="256" cy="200" r="8" fill="#ffb74d"/>
  <rect x="150" y="200" width="6" height="92" fill="#ffb74d" transform="rotate(-25 256 200)"/>
  <text x="256" y="420" font-family="system-ui, sans-serif" font-size="88" font-weight="700"
        fill="#e879f9" text-anchor="middle">FX</text>
</svg>
```

- [ ] **Step 2: Add a PNG rasterizer script**

```bash
npm install -D sharp
```

```javascript
// scripts/generate-icons.mjs
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('../static/icon.svg', import.meta.url));

for (const size of [192, 512]) {
	await sharp(svg)
		.resize(size, size)
		.png()
		.toFile(new URL(`../static/icon-${size}.png`, import.meta.url));
	console.log(`wrote icon-${size}.png`);
}
```

- [ ] **Step 3: Run it to generate the PNGs**

```bash
node scripts/generate-icons.mjs
```

Expected: prints `wrote icon-192.png` and `wrote icon-512.png`, both files exist under `static/`.

- [ ] **Step 4: Wire `@vite-pwa/sveltekit` into the Vite config**

Open `vite.config.ts`. Add the import and plugin alongside the existing `sveltekit()` plugin:

```typescript
import { SvelteKitPWA } from '@vite-pwa/sveltekit';
```

Inside `plugins: [...]`, add after `sveltekit()`:

```typescript
		SvelteKitPWA({
			registerType: 'autoUpdate',
			manifest: {
				name: 'SP-404 MKII FX Controller',
				short_name: 'SP-404 FX',
				description: 'Live MIDI control for the Roland SP-404 MKII effect buses',
				theme_color: '#0c0c0c',
				background_color: '#0c0c0c',
				display: 'standalone',
				icons: [
					{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
					{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' }
				]
			}
		})
```

- [ ] **Step 5: Verify the production build includes the manifest and service worker**

```bash
npm run build
test -f build/manifest.webmanifest && echo "MANIFEST OK"
ls build/sw.js 2>/dev/null && echo "SW OK" || ls build/*.js | grep -i worker
```

Expected: `MANIFEST OK` printed, and a service worker file present in `build/`.

- [ ] **Step 6: Commit**

```bash
git add static/icon.svg static/icon-192.png static/icon-512.png scripts/generate-icons.mjs vite.config.ts package.json package-lock.json
git commit -m "feat: add PWA manifest, generated icons, and service worker"
```

**Addendum — what actually shipped (as-built, differs from Steps 1-6's code above):**

The installed `@vite-pwa/sveltekit@2.0.6` has no `SvelteKitPWA(...)` sibling-plugin export for this SvelteKit version (`3.4.1`) — that export only exists in a `legacy` sub-path for older SvelteKit. The real API for this version is `withPwa(kitConfig, pwaOptions)`, which *wraps* the existing `sveltekit()`-equivalent config object (the same one holding `compilerOptions`/`adapter`/`paths` from Task 9) rather than sitting beside it as a second plugin. See the actual `vite.config.ts` on disk for the working shape.

Two more pieces were required beyond the plan's original file list, because `@vite-pwa/sveltekit` sets `disableTransformIndexHtmlPluginHooks = true` and does not inject the manifest `<link>`/SW-registration `<script>` into `src/app.html` at all — instead it exposes them through a `virtual:pwa-info` module meant to be rendered from Svelte itself:
- `src/routes/+layout.svelte` — imports `{ pwaInfo } from 'virtual:pwa-info'` and renders `{@html pwaInfo.webManifest.linkTag}` / `{@html pwaInfo.registerSW?.scriptTag ?? ''}` inside `<svelte:head>`, guarded by `{#if pwaInfo}`.
- `src/app.d.ts` — adds `/// <reference types="@unplugin-pwa/core/info" />` so `virtual:pwa-info`'s types resolve for `svelte-check`.

`src/app.html` itself needed no change (confirmed by inspecting the built output — no manifest/SW tags are injected there).

`generateSW.globStrict: false` was added to the PWA options because the plugin's default `prerendered/**/*.{html,json}` glob never matches anything in this pure-client SPA (no prerendered routes), which otherwise hard-fails the build; this downgrades that specific mismatch to a (harmless, expected) build-time warning.

`scripts/generate-icons.mjs`'s `sharp(...).toFile(...)` call needed a string path (`fileURLToPath(new URL(...))`), not a bare `URL` object — the installed `sharp` version throws on a raw `URL`.

An additional dependency, `magicast`, was pulled in as a peer dependency `@vite-pwa/sveltekit`'s `generateSW` step requires.

---

### Task 19: Deployment notes

**Files:**
- Create: `docs/deploy.md`

No CI/CD is set up in this plan — deploying publishes the app to the internet, which needs the user's explicit go-ahead and choice of host. This task only documents the manual steps.

- [ ] **Step 1: Write the deployment doc**

```markdown
# Deploying

The app is a static build (`npm run build` → `build/`). Two manual options:

## Netlify (drag and drop)

1. `npm run build`
2. Go to https://app.netlify.com/drop and drag the `build/` folder in.
3. Netlify serves it over HTTPS immediately — required for Web MIDI.

## GitHub Pages

1. Create a GitHub repo for this project (ask before doing this — it's a
   public-visibility decision).
2. Build with the repo name as the base path, e.g. for
   `github.com/<user>/sp404-fx-controller`:
   ```bash
   BASE_PATH=/sp404-fx-controller npm run build
   ```
3. Push the contents of `build/` to the `gh-pages` branch (e.g. with the
   `gh-pages` npm package, or a manual `git subtree push`).
4. Enable GitHub Pages for that branch in the repo settings.

Either way: open the resulting HTTPS URL on the Android phone, then use
"Add to Home Screen" in Chrome so it installs as a PWA.
```

- [ ] **Step 2: Commit**

```bash
git add docs/deploy.md
git commit -m "docs: add manual deployment notes"
```

---

### Task 20: Manual hardware test checklist

**Files:**
- Create: `docs/testing-checklist.md`

- [ ] **Step 1: Write the checklist**

```markdown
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
```

- [ ] **Step 2: Commit**

```bash
git add docs/testing-checklist.md
git commit -m "docs: add manual hardware test checklist"
```

---

## Self-review notes

- **Spec coverage:** architecture (Tasks 1-2, 9), MIDI mapping/effect tables (Task 4), CC encoding (Task 5), two UI modes sharing the same CC data (Tasks 10-14, 17), parameter label overrides with manual renaming sourced from the hardware's own screen (Tasks 6, 16), presets (Tasks 8, 15), error handling for unsupported/disconnected MIDI (Tasks 5, 16), testing approach matching the spec (unit tests Tasks 4-8, manual checklist Task 20), PWA/offline (Task 18), out-of-scope iOS and hardware-state-sync are explicitly called out rather than silently dropped (Task 20's last section, spec's Out of scope).
- **Type consistency checked:** `BusState` (Task 7) is imported unchanged by `presets.ts` (Task 8), `EffectJamView`/`MixerView` (Tasks 13-14), and `+page.svelte` (Task 17). `LabelOverrides` (Task 6) is imported unchanged everywhere it's used. `CTRL_CC_BY_INDEX` (Task 5) is used in `+page.svelte` to map a ctrl index to the right CC — matches the 6-element `ctrl` tuple order from Task 7.
