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
