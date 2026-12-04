<script lang="ts">
	import { CHANNELS, effectsForChannel, performanceEffectsForChannel } from '#lib/effects-data.ts';
	import type { BusState } from '#lib/stores/busState.svelte.ts';
	import { labelsFor, type LabelOverrides } from '#lib/param-labels.ts';
	import EffectPad from './EffectPad.svelte';

	let {
		activeChannel,
		states,
		labelOverrides,
		onselecteffect,
		ontoggleefx,
		onpadctrlchange,
		onpadstart,
		onpadend
	}: {
		activeChannel: number;
		states: Record<number, BusState>;
		labelOverrides: LabelOverrides;
		onselecteffect: (channel: number, effectIndex: number) => void;
		ontoggleefx: (channel: number) => void;
		onpadctrlchange: (channel: number, effectIndex: number, ctrlIndex: number, value: number) => void;
		onpadstart: (channel: number, effectIndex: number) => void;
		onpadend: (channel: number, effectIndex: number) => void;
	} = $props();

	const zeroCtrl = [0, 0, 0, 0, 0, 0] as [number, number, number, number, number, number];

	function valuesFor(channel: number, effectIndex: number) {
		return states[channel]?.ctrlByEffect[effectIndex] ?? zeroCtrl;
	}

	function labelsForEffect(channel: number, effectName: string) {
		return labelsFor(String(channel), effectName, labelOverrides);
	}

	function touchToggle(event: PointerEvent, channel: number) {
		if (event.pointerType !== 'touch' && event.pointerType !== 'pen' && event.pointerType !== 'mouse') return;
		event.preventDefault();
		ontoggleefx(channel);
	}
</script>

<section class="control-wall" aria-label="All buses live effect wall">
	<div class="wall-heading">
		<div>
			<p>PAINT THE SOUND</p>
			<strong>DRAG THE BRUSH · MIX THE EFFECT</strong>
		</div>
		<span>5 COLOUR LANES</span>
	</div>
	<div class="wall-grid">
		{#each CHANNELS as channel (channel.channel)}
			{@const effects = effectsForChannel(channel.channel)}
			{@const items = performanceEffectsForChannel(channel.channel)}
			{@const state = states[channel.channel]}
			<section class="bus-column {channel.group}" class:current={channel.channel === activeChannel} aria-label={`${channel.label} effect templates`}>
				<button class="bus-heading" class:active={channel.channel === activeChannel} type="button" onclick={() => onselecteffect(channel.channel, state.effectIndex)}>
					<span class="bus-led"></span>
					<span>{channel.label}</span>
					<small>{state.efxOn ? 'ON' : 'OFF'}</small>
				</button>
				<div class="bus-effects">
					{#each items as item (item.lookup)}
						{@const effectIndex = effects.indexOf(item.lookup)}
						<EffectPad
							name={item.label}
							index={effectIndex}
							selected={effectIndex === state.effectIndex}
							density="compact"
							labels={labelsForEffect(channel.channel, item.lookup)}
							values={valuesFor(channel.channel, effectIndex)}
							onselect={() => onselecteffect(channel.channel, effectIndex)}
							onchange={(index, ctrlIndex, value) => onpadctrlchange(channel.channel, index, ctrlIndex, value)}
							onstart={() => onpadstart(channel.channel, effectIndex)}
							onend={() => onpadend(channel.channel, effectIndex)}
						/>
					{/each}
				</div>
				<button class="bus-switch" class:on={state.efxOn} type="button" aria-label={`Toggle EFX for ${channel.label}`} onpointerdown={(event) => touchToggle(event, channel.channel)}>
					<span class="switch-led"></span> EFX {state.efxOn ? 'ON' : 'OFF'}
				</button>
			</section>
		{/each}
	</div>
</section>

<style>
	.control-wall { display: none; }
	@media (max-width: 900px) and (orientation: landscape) {
		.control-wall { display: block; min-height: calc(100dvh - 48px); padding: 6px; box-sizing: border-box; background: repeating-linear-gradient(0deg, rgba(62,48,36,0.035) 0 1px, transparent 1px 5px), #e8dfd0; }
		.wall-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0 4px 7px; color: #6b5d51; font: 700 0.48rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.08em; }
		.wall-heading p { margin: 0 0 3px; color: #241f1a; font: 800 0.82rem/1 'Iowan Old Style', 'Palatino Linotype', Georgia, serif; letter-spacing: 0.02em; text-transform: uppercase; }
		.wall-heading strong { color: #a63120; font-size: 0.4rem; }
		.wall-heading > span { color: #806d5d; white-space: nowrap; }
		.wall-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 4px; }
		.bus-column { position: relative; min-width: 0; padding: 4px 4px 5px; border: 0; border-left: 2px solid rgba(36,31,26,0.16); border-radius: 0; background: transparent; }
		.bus-column.bus12 { --accent: #ef5a3c; --accent-soft: rgba(239,90,60,0.18); }
		.bus-column.bus34 { --accent: #2f7d32; --accent-soft: rgba(47,125,50,0.16); }
		.bus-column.input { --accent: #147d92; --accent-soft: rgba(20,125,146,0.16); }
		.bus-column.current { border-left-color: var(--accent); }
		.bus-heading { display: flex; align-items: center; gap: 4px; width: 100%; margin: 0 0 6px; padding: 4px 3px 6px; border: 2px solid #241f1a; border-radius: 6px 13px 5px 10px; background: #f6efe3; color: #241f1a; font: 800 0.56rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.04em; text-transform: uppercase; text-align: left; box-shadow: 2px 3px 0 rgba(36,31,26,0.18); }
		.bus-heading small { margin-left: auto; color: #806d5d; font-size: 0.4rem; }
		.bus-heading.active { background: var(--accent); color: #fffaf0; }
		.bus-led, .switch-led { width: 5px; height: 5px; flex: 0 0 auto; border-radius: 50%; background: #b6a797; }
		.bus-heading.active .bus-led, .bus-column.current .bus-led { background: #fffaf0; box-shadow: 0 0 8px #fffaf0; }
		.bus-effects { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px; }
		.bus-switch { display: flex; align-items: center; justify-content: center; gap: 4px; margin-top: 4px; padding: 5px 2px; border: 2px solid #241f1a; border-radius: 5px 10px 4px 8px; background: #f6efe3; color: #806d5d; font: 800 0.42rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.05em; touch-action: none; user-select: none; }
		.bus-switch.on { color: #fffaf0; border-color: #241f1a; background: var(--accent); box-shadow: 2px 3px 0 rgba(36,31,26,0.18); }
		.bus-switch.on .switch-led { background: #fffaf0; box-shadow: 0 0 8px #fffaf0; }
	}
</style>
