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

	private assertValidChannel(channel: number): void {
		if (!(channel in this.channels)) {
			throw new RangeError(`channel must be 1-5, got ${channel}`);
		}
	}

	get(channel: number): BusState {
		this.assertValidChannel(channel);
		return this.channels[channel];
	}

	getAll(): Record<number, BusState> {
		return $state.snapshot(this.channels);
	}

	setAll(next: Record<number, BusState>): void {
		this.channels = structuredClone(next);
	}

	updateCtrl(channel: number, ctrlIndex: number, value: number): void {
		this.assertValidChannel(channel);
		if (ctrlIndex < 0 || ctrlIndex > 5) {
			throw new RangeError(`ctrlIndex must be 0-5, got ${ctrlIndex}`);
		}
		const ctrl = [...this.channels[channel].ctrl] as BusState['ctrl'];
		ctrl[ctrlIndex] = value;
		this.channels = { ...this.channels, [channel]: { ...this.channels[channel], ctrl } };
	}

	updateEffect(channel: number, effectIndex: number): void {
		this.assertValidChannel(channel);
		this.channels = {
			...this.channels,
			[channel]: { ...this.channels[channel], effectIndex }
		};
	}

	updateEfxOn(channel: number, efxOn: boolean): void {
		this.assertValidChannel(channel);
		this.channels = { ...this.channels, [channel]: { ...this.channels[channel], efxOn } };
	}
}

export function createBusStateStore(): BusStateStore {
	return new BusStateStore();
}
