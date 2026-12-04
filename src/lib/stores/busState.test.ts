import { describe, expect, it } from 'vitest';
import { BusStateStore, initialAllBusState, initialBusState } from './busState.svelte';

describe('initialBusState', () => {
	it('starts with effect 0 (Off), EFX off, and all ctrl values at 0', () => {
		expect(initialBusState()).toEqual({
			effectIndex: 0,
			efxOn: false,
			ctrl: [0, 0, 0, 0, 0, 0],
			ctrlByEffect: { 0: [0, 0, 0, 0, 0, 0] }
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
		store.updateCtrl(1, 0, 2, 64);
		expect(store.get(1).ctrl).toEqual([0, 0, 64, 0, 0, 0]);
		expect(store.get(2).ctrl).toEqual([0, 0, 0, 0, 0, 0]);
	});

	it('updateEffect changes the effect index for that channel', () => {
		const store = new BusStateStore();
		store.updateEffect(3, 20);
		expect(store.get(3).effectIndex).toBe(20);
	});

	it('keeps independent ctrl values for each effect on a channel', () => {
		const store = new BusStateStore();
		store.updateEffect(1, 26);
		store.updateCtrl(1, 26, 0, 96);
		store.updateEffect(1, 39);
		store.updateCtrl(1, 39, 0, 24);
		store.updateEffect(1, 26);

		expect(store.get(1).ctrl).toEqual([96, 0, 0, 0, 0, 0]);
		store.updateEffect(1, 39);
		expect(store.get(1).ctrl).toEqual([24, 0, 0, 0, 0, 0]);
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

	// Note: this Vitest project runs under environment: 'node', where $state()
	// never produces a real reactive Proxy, so this test can't regress-guard
	// the Proxy-wrapping bug that originally broke getAll() in a real browser
	// (structuredClone throws DataCloneError on a live $state proxy). That bug
	// was caught via manual/Playwright browser testing, not this test. Keeping
	// it anyway: it still catches a future BusState field that isn't
	// structured-clone-safe (a function, class instance, Symbol, etc).
	it('getAll returns a value that survives structuredClone (needed by presets.ts)', () => {
		const store = new BusStateStore();
		store.updateEffect(2, 5);
		const snapshot = store.getAll();
		expect(() => structuredClone(snapshot)).not.toThrow();
	});

	describe('invalid input', () => {
		it('get throws for an invalid channel', () => {
			const store = new BusStateStore();
			expect(() => store.get(0)).toThrow(RangeError);
			expect(() => store.get(6)).toThrow(RangeError);
		});

		it('updateCtrl throws for an invalid channel', () => {
			const store = new BusStateStore();
			expect(() => store.updateCtrl(6, 0, 0, 64)).toThrow(RangeError);
		});

		it('updateEffect throws for an invalid channel (no longer silently corrupts state)', () => {
			const store = new BusStateStore();
			expect(() => store.updateEffect(6, 20)).toThrow(RangeError);
		});

		it('updateEfxOn throws for an invalid channel', () => {
			const store = new BusStateStore();
			expect(() => store.updateEfxOn(6, true)).toThrow(RangeError);
		});

		it('updateCtrl throws for an out-of-range ctrlIndex', () => {
			const store = new BusStateStore();
			expect(() => store.updateCtrl(1, 0, 6, 64)).toThrow(RangeError);
			expect(() => store.updateCtrl(1, 0, -1, 64)).toThrow(RangeError);
		});
	});
});
