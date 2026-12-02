// Roland SP-404 MKII reference manual v5.50, MIDI implementation chart.
export const MIDI_CC = {
	CTRL1: 16,
	CTRL2: 17,
	CTRL3: 18,
	EFX_SWITCH: 19,
	CTRL4: 80,
	CTRL5: 81,
	CTRL6: 82,
	EFX_NUMBER: 83
} as const;

export const CTRL_CC_BY_INDEX: readonly number[] = [
	MIDI_CC.CTRL1,
	MIDI_CC.CTRL2,
	MIDI_CC.CTRL3,
	MIDI_CC.CTRL4,
	MIDI_CC.CTRL5,
	MIDI_CC.CTRL6
];

export function clampMidiValue(value: number): number {
	return Math.max(0, Math.min(127, Math.round(value)));
}

export function buildControlChangeMessage(channel: number, cc: number, value: number): number[] {
	if (channel < 1 || channel > 16) {
		throw new RangeError(`channel must be 1-16, got ${channel}`);
	}
	const status = 0xb0 + (channel - 1);
	return [status, cc, clampMidiValue(value)];
}

export function efxSwitchValue(on: boolean): number {
	return on ? 127 : 0;
}

export interface MidiConnectionState {
	status: 'unsupported' | 'disconnected' | 'connected' | 'no-access';
	error: string | null;
}

export interface MidiOutputInfo {
	id: string;
	name: string;
}

export class MidiConnection {
	state: MidiConnectionState = { status: 'disconnected', error: null };
	selectedOutputId: string | null = null;

	private access: MIDIAccess | null = null;

	async connect(): Promise<void> {
		if (!('requestMIDIAccess' in navigator)) {
			this.state = { status: 'unsupported', error: 'Web MIDI API not available in this browser' };
			return;
		}
		try {
			this.access = await navigator.requestMIDIAccess();
			this.refreshState();
			this.access.onstatechange = () => this.refreshState();
		} catch (err) {
			this.state = { status: 'no-access', error: err instanceof Error ? err.message : String(err) };
		}
	}

	private refreshState(): void {
		const outputs = this.listOutputs();
		this.state = { status: outputs.length > 0 ? 'connected' : 'disconnected', error: null };
		if (this.selectedOutputId && !outputs.some((o) => o.id === this.selectedOutputId)) {
			this.selectedOutputId = null;
		}
		if (outputs.length > 0 && !this.selectedOutputId) {
			this.selectedOutputId = outputs[0].id;
		}
	}

	listOutputs(): MidiOutputInfo[] {
		if (!this.access) return [];
		return Array.from(this.access.outputs.values()).map((output) => ({
			id: output.id,
			name: output.name ?? output.id
		}));
	}

	selectOutput(id: string): void {
		this.selectedOutputId = id;
	}

	send(message: number[]): void {
		if (!this.access || !this.selectedOutputId) return;
		const output = this.access.outputs.get(this.selectedOutputId);
		output?.send(message);
	}
}
