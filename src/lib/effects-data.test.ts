import { describe, expect, it } from 'vitest';
import { CHANNELS, effectsForChannel, groupForChannel, performanceEffectsForChannel } from './effects-data';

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

	it('provides six labeled live templates for every bus group', () => {
		expect(performanceEffectsForChannel(1).map((item) => item.label)).toEqual([
			'Phaser',
			'Delay',
			'Reverb',
			'Stopper',
			'DJFX Delay',
			'Super Filter'
		]);
		expect(performanceEffectsForChannel(3)).toHaveLength(6);
		expect(performanceEffectsForChannel(5)).toHaveLength(6);
	});
});
