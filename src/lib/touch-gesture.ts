export interface TouchMappingInput {
	x: number;
	y: number;
	width: number;
	height: number;
	angle: number;
	speed: number;
	pressure: number;
	distance: number;
}

const MIDI_MAX = 127;

function midi(value: number): number {
	return Math.max(0, Math.min(MIDI_MAX, Math.round(value)));
}

function ratio(value: number, max: number): number {
	if (max <= 0) return 0;
	return Math.max(0, Math.min(1, value / max));
}

export function mapTouchToControls(input: TouchMappingInput): [number, number, number, number, number, number] {
	const x = midi(ratio(input.x, input.width) * MIDI_MAX);
	const y = midi((1 - ratio(input.y, input.height)) * MIDI_MAX);
	const angleRatio = Math.max(0, Math.min(1, (input.angle + Math.PI) / (Math.PI * 2)));
	const maxDistance = Math.hypot(input.width, input.height);

	return [
		x,
		y,
		Math.floor(angleRatio * MIDI_MAX),
		midi(ratio(input.speed, 2) * MIDI_MAX),
		midi(input.pressure * MIDI_MAX),
		midi(ratio(input.distance, maxDistance) * MIDI_MAX)
	];
}
