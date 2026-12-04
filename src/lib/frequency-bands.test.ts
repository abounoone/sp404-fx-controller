import { describe, expect, it } from 'vitest';
import { readFrequencyBands } from './frequency-bands';

describe('readFrequencyBands', () => {
	it('averages low, mid, and high spectrum regions independently', () => {
		const spectrum = new Uint8Array(12);
		spectrum.fill(255, 0, 3);
		spectrum.fill(128, 3, 8);
		spectrum.fill(64, 8, 12);

		expect(readFrequencyBands(spectrum)).toEqual({
			low: 1,
			mid: 0.502,
			high: 0.251
		});
	});

	it('returns silence for an empty or zero spectrum', () => {
		expect(readFrequencyBands(new Uint8Array())).toEqual({ low: 0, mid: 0, high: 0 });
		expect(readFrequencyBands(new Uint8Array(12))).toEqual({ low: 0, mid: 0, high: 0 });
	});
});
