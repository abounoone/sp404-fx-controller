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
		.control-wall { display: block; min-height: calc(100dvh - 48px); padding: 6px; box-sizing: border-box; background: linear-gradient(135deg, #f8f6f3, #ebe8e3); }
		.wall-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0 4px 7px; color: #8a817a; font: 700 0.48rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.08em; }
		.wall-heading p { margin: 0 0 3px; color: #332d29; font: 800 0.82rem/1 'Iowan Old Style', 'Palatino Linotype', Georgia, serif; letter-spacing: 0.02em; text-transform: uppercase; }
		.wall-heading strong { color: #c45d4e; font-size: 0.4rem; }
		.wall-heading > span { color: #a0968f; white-space: nowrap; }
		.wall-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 4px; }
		.bus-column { position: relative; min-width: 0; padding: 4px 4px 5px; border: 0; border-left: 1px solid rgba(74,65,59,0.12); border-radius: 0; background: transparent; }
		.bus-column.bus12 { --accent: #ef5a3c; --accent-soft: rgba(239,90,60,0.18); }
		.bus-column.bus34 { --accent: #2f7d32; --accent-soft: rgba(47,125,50,0.16); }
		.bus-column.input { --accent: #147d92; --accent-soft: rgba(20,125,146,0.16); }
		.bus-column.current { border-left-color: var(--accent); }
		.bus-heading { display: flex; align-items: center; gap: 4px; width: 100%; margin: 0 0 6px; padding: 4px 3px 6px; border: 1px solid rgba(74,65,59,0.14); border-radius: 999px; background: rgba(255,255,255,0.54); color: #514741; font: 800 0.56rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.04em; text-transform: uppercase; text-align: left; box-shadow: 0 4px 12px rgba(62,49,42,0.08); }
		.bus-heading small { margin-left: auto; color: #a0968f; font-size: 0.4rem; }
		.bus-heading.active { background: color-mix(in srgb, var(--accent) 20%, white); color: #332d29; border-color: color-mix(in srgb, var(--accent) 44%, transparent); }
		.bus-led, .switch-led { width: 5px; height: 5px; flex: 0 0 auto; border-radius: 50%; background: #c5bdb6; }
		.bus-heading.active .bus-led, .bus-column.current .bus-led { background: var(--accent); box-shadow: 0 0 8px color-mix(in srgb, var(--accent) 55%, transparent); }
		.bus-effects { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px; }
		.bus-switch { display: flex; align-items: center; justify-content: center; gap: 4px; margin-top: 4px; padding: 5px 2px; border: 1px solid rgba(74,65,59,0.14); border-radius: 999px; background: rgba(255,255,255,0.54); color: #8a817a; font: 800 0.42rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.05em; touch-action: none; user-select: none; }
		.bus-switch.on { color: #fffaf7; border-color: transparent; background: var(--accent); box-shadow: 0 6px 15px color-mix(in srgb, var(--accent) 28%, transparent); }
		.bus-switch.on .switch-led { background: #fffaf7; box-shadow: 0 0 8px #fffaf7; }
	}
</style>
