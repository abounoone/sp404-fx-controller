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

	it('builds a status byte of 0xBF for channel 16', () => {
		expect(buildControlChangeMessage(16, MIDI_CC.CTRL1, 0)).toEqual([0xbf, 16, 0]);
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
