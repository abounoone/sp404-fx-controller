export type CtrlValues = [number, number, number, number, number, number];

export interface BusState {
	effectIndex: number;
	efxOn: boolean;
	ctrl: CtrlValues;
	ctrlByEffect: Record<number, CtrlValues>;
}

function zeroCtrl(): CtrlValues {
	return [0, 0, 0, 0, 0, 0];
}

function cloneCtrl(value: readonly number[] | undefined): CtrlValues {
	return [0, 1, 2, 3, 4, 5].map((index) => value?.[index] ?? 0) as CtrlValues;
}

export function initialBusState(): BusState {
	const ctrl = zeroCtrl();
	return { effectIndex: 0, efxOn: false, ctrl, ctrlByEffect: { 0: [...ctrl] as CtrlValues } };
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
		const normalized = Object.fromEntries(
			Object.entries(next).map(([channel, state]) => {
				const ctrlByEffect = Object.fromEntries(
					Object.entries(state.ctrlByEffect ?? {}).map(([effect, ctrl]) => [effect, cloneCtrl(ctrl)])
				) as Record<number, CtrlValues>;
				if (!ctrlByEffect[state.effectIndex]) ctrlByEffect[state.effectIndex] = cloneCtrl(state.ctrl);
				return [channel, { ...state, ctrl: cloneCtrl(state.ctrl), ctrlByEffect }];
			})
		) as Record<number, BusState>;
		this.channels = structuredClone(normalized);
	}

	updateCtrl(channel: number, effectIndex: number, ctrlIndex: number, value: number): void {
		this.assertValidChannel(channel);
		if (ctrlIndex < 0 || ctrlIndex > 5) {
			throw new RangeError(`ctrlIndex must be 0-5, got ${ctrlIndex}`);
		}
		const current = this.channels[channel];
		const ctrl = [...(current.ctrlByEffect[effectIndex] ?? zeroCtrl())] as CtrlValues;
		ctrl[ctrlIndex] = value;
		const ctrlByEffect = { ...current.ctrlByEffect, [effectIndex]: ctrl };
		this.channels = {
			...this.channels,
			[channel]: {
				...current,
				ctrl: effectIndex === current.effectIndex ? ctrl : current.ctrl,
				ctrlByEffect
			}
		};
	}

	updateEffect(channel: number, effectIndex: number): void {
		this.assertValidChannel(channel);
		const current = this.channels[channel];
		const ctrlByEffect = { ...current.ctrlByEffect };
		const nextCtrl = ctrlByEffect[effectIndex] ?? zeroCtrl();
		ctrlByEffect[effectIndex] = [...nextCtrl] as CtrlValues;
		this.channels = {
			...this.channels,
			[channel]: {
				...current,
				effectIndex,
				ctrl: [...nextCtrl] as CtrlValues,
				ctrlByEffect
			}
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
