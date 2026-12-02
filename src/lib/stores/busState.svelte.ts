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
