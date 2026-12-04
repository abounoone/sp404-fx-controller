export type ChannelGroup = 'bus12' | 'bus34' | 'input';

export interface ChannelInfo {
	channel: number;
	group: ChannelGroup;
	label: string;
}

export const CHANNELS: ChannelInfo[] = [
	{ channel: 1, group: 'bus12', label: 'Bus 1' },
	{ channel: 2, group: 'bus12', label: 'Bus 2' },
	{ channel: 3, group: 'bus34', label: 'Bus 3' },
	{ channel: 4, group: 'bus34', label: 'Bus 4' },
	{ channel: 5, group: 'input', label: 'Input' }
];

// CC#83 value -> effect name. Index 0 is always "Off". Source: Roland
// SP-404 MKII reference manual v5.50, "Control change messages and
// corresponding effects".
export const EFFECTS_BUS12: string[] = [
	'Off',
	'Direct FX1',
	'Direct FX2',
	'Direct FX3',
	'Direct FX4',
	'Direct FX5',
	'Scatter',
	'Downer',
	'Ha-Dou',
	'Ko-Da-Ma',
	'Zan-Zou',
	'To-Gu-Ro',
	'SBF',
	'Stopper',
	'Tape Echo',
	'TimeCtrlDly',
	'Super Filter',
	'WrmSaturator',
	'303 VinylSim',
	'404 VinylSim',
	'Cassette Sim',
	'Lo-fi',
	'Reverb',
	'Chorus',
	'JUNO Chorus',
	'Flanger',
	'Phaser',
	'Wah',
	'Slicer',
	'Tremolo/Pan',
	'Chromatic PS',
	'Hyper-Reso',
	'Ring Mod',
	'Crusher',
	'Overdrive',
	'Distortion',
	'Equalizer',
	'Compressor',
	'SX Reverb',
	'SX Delay',
	'Cloud Delay',
	'Back Spin',
	'DJFX Delay'
];

export const EFFECTS_BUS34: string[] = [
	'Off',
	'303 VinylSim',
	'404 VinylSim',
	'Cassette Sim',
	'Lo-fi',
	'Downer',
	'Compressor',
	'Equalizer',
	'Isolator',
	'Super Filter',
	'Filter+Drive',
	'WrmSaturator',
	'Overdrive',
	'Distortion',
	'Crusher',
	'Ring Mod',
	'SBF',
	'Resonator',
	'Hyper-Reso',
	'Chromatic PS',
	'Reverb',
	'Ha-Dou',
	'Zan-Zou',
	'Sync Delay',
	'TimeCtrlDly',
	'Ko-Da-Ma',
	'Tape Echo',
	'Chorus',
	'JUNO Chorus',
	'Flanger',
	'Phaser',
	'Wah',
	'Slicer',
	'Tremolo/Pan',
	'To-Gu-Ro',
	'DJFX Looper',
	'Scatter',
	'SX Reverb',
	'SX Delay',
	'Cloud Delay',
	'DJFX Delay'
];

export const EFFECTS_INPUT: string[] = [
	'Off',
	'Auto Pitch',
	'Vocoder',
	'Harmony',
	'Gt Amp Sim',
	'Chorus',
	'JUNO Chorus',
	'Reverb',
	'TimeCtrlDly',
	'Chromatic PS',
	'Downer',
	'WrmSaturator',
	'303 VinylSim',
	'404 VinylSim',
	'Cassette Sim',
	'Lo-fi',
	'Equalizer',
	'Compressor'
];

export function groupForChannel(channel: number): ChannelGroup {
	const info = CHANNELS.find((c) => c.channel === channel);
	if (!info) {
		throw new RangeError(`channel must be 1-5, got ${channel}`);
	}
	return info.group;
}

export function effectsForGroup(group: ChannelGroup): string[] {
	switch (group) {
		case 'bus12':
			return EFFECTS_BUS12;
		case 'bus34':
			return EFFECTS_BUS34;
		case 'input':
			return EFFECTS_INPUT;
	}
}

export function effectsForChannel(channel: number): string[] {
	return effectsForGroup(groupForChannel(channel));
}

export function performanceEffectsForChannel(channel: number): { label: string; lookup: string }[] {
	const group = groupForChannel(channel);
	const preferred =
		group === 'bus12'
			? [
					{ label: 'Phaser', lookup: 'Phaser' },
					{ label: 'Delay', lookup: 'SX Delay' },
					{ label: 'Reverb', lookup: 'Reverb' },
					{ label: 'Stopper', lookup: 'Stopper' },
					{ label: 'DJFX Delay', lookup: 'DJFX Delay' },
					{ label: 'Super Filter', lookup: 'Super Filter' }
				]
			: group === 'bus34'
				? [
						{ label: 'Phaser', lookup: 'Phaser' },
						{ label: 'Delay', lookup: 'SX Delay' },
						{ label: 'Reverb', lookup: 'Reverb' },
						{ label: 'DJFX Looper', lookup: 'DJFX Looper' },
						{ label: 'DJFX Delay', lookup: 'DJFX Delay' },
						{ label: 'Super Filter', lookup: 'Super Filter' }
					]
				: [
						{ label: 'Auto Pitch', lookup: 'Auto Pitch' },
						{ label: 'Vocoder', lookup: 'Vocoder' },
						{ label: 'Chorus', lookup: 'Chorus' },
						{ label: 'Reverb', lookup: 'Reverb' },
						{ label: 'TimeCtrlDly', lookup: 'TimeCtrlDly' },
						{ label: 'Compressor', lookup: 'Compressor' }
					];
	return preferred.filter((item) => effectsForChannel(channel).includes(item.lookup));
}
