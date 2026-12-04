import { describe, expect, it } from 'vitest';
import { mapTouchToControls } from './touch-gesture';

describe('touch gesture mapping', () => {
	it('maps the touch position to the first two MIDI controls', () => {
		expect(
			mapTouchToControls({
				x: 0,
				y: 0,
				width: 100,
				height: 100,
				angle: 0,
				speed: 0,
				pressure: 0,
				distance: 0
			})
		).toEqual([0, 127, 63, 0, 0, 0]);

		expect(
			mapTouchToControls({
				x: 100,
				y: 100,
				width: 100,
				height: 100,
				angle: Math.PI,
				speed: 0,
				pressure: 0,
				distance: 0
			})
		).toEqual([127, 0, 127, 0, 0, 0]);
	});

	it('maps gesture energy, pressure and two-finger distance', () => {
		expect(
			mapTouchToControls({
				x: 50,
				y: 50,
				width: 100,
				height: 100,
				angle: Math.PI / 2,
				speed: 2,
				pressure: 0.5,
				distance: 100
			})
		).toEqual([64, 64, 95, 127, 64, 90]);
	});

	it('clamps values to the MIDI range', () => {
		expect(
			mapTouchToControls({
				x: -10,
				y: 200,
				width: 100,
				height: 100,
				angle: -Math.PI,
				speed: -2,
				pressure: 2,
				distance: 1000
			})
		).toEqual([0, 0, 0, 0, 127, 127]);
	});
});
