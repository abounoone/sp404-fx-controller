export interface FrequencyBands {
	low: number;
	mid: number;
	high: number;
}

function average(data: Uint8Array, start: number, end: number): number {
	if (end <= start) return 0;
	let total = 0;
	for (let index = start; index < end; index += 1) total += data[index] ?? 0;
	return Math.round((total / (end - start) / 255) * 1000) / 1000;
}

export function readFrequencyBands(data: Uint8Array): FrequencyBands {
	if (data.length === 0) return { low: 0, mid: 0, high: 0 };
	const lowEnd = Math.max(1, Math.floor(data.length * 0.25));
	const midEnd = Math.max(lowEnd + 1, Math.floor(data.length * 0.67));
	return {
		low: average(data, 0, lowEnd),
		mid: average(data, lowEnd, Math.min(data.length, midEnd)),
		high: average(data, Math.min(data.length, midEnd), data.length)
	};
}
