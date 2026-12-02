<!-- src/lib/components/EffectJamView.svelte -->
<script lang="ts">
	import type { BusState } from '#lib/stores/busState.svelte.ts';
	import { effectsForChannel } from '#lib/effects-data.ts';
	import { labelsFor, type LabelOverrides } from '#lib/param-labels.ts';
	import Slider from './Slider.svelte';

	let {
		channel,
		state,
		labelOverrides,
		onselecteffect,
		ontoggleefx,
		onctrlchange
	}: {
		channel: number;
		state: BusState;
		labelOverrides: LabelOverrides;
		onselecteffect: (index: number) => void;
		ontoggleefx: () => void;
		onctrlchange: (ctrlIndex: number, value: number) => void;
	} = $props();

	let effects = $derived(effectsForChannel(channel));
	let effectName = $derived(effects[state.effectIndex] ?? 'Off');
	let labels = $derived(labelsFor(String(channel), effectName, labelOverrides));
</script>

<div class="jam-view">
	<div class="effect-grid">
		{#each effects as name, index (index)}
			<button
				class:selected={index === state.effectIndex}
				aria-pressed={index === state.effectIndex}
				onclick={() => onselecteffect(index)}
			>
				{name}
			</button>
		{/each}
	</div>

	<button class="efx-switch" class:on={state.efxOn} aria-pressed={state.efxOn} onclick={ontoggleefx}>
		EFX {state.efxOn ? 'ON' : 'OFF'}
	</button>

	<div class="sliders">
		{#each labels as label, i (i)}
			<Slider {label} value={state.ctrl[i]} onchange={(v) => onctrlchange(i, v)} />
		{/each}
	</div>
</div>

<style>
	.jam-view {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 12px;
	}
	.effect-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 6px;
		max-height: 40vh;
		overflow-y: auto;
	}
	.effect-grid button {
		background: #1a1a1a;
		color: #ccc;
		border: 1px solid #333;
		border-radius: 8px;
		padding: 10px 4px;
		font-size: 0.8rem;
	}
	.effect-grid button.selected {
		background: #3a2a1a;
		color: #ffb74d;
		border-color: #ffb74d;
	}
	.efx-switch {
		align-self: flex-start;
		background: #222;
		color: #888;
		border: 1px solid #444;
		border-radius: 20px;
		padding: 8px 16px;
	}
	.efx-switch.on {
		background: #1b3a1b;
		color: #7cfc00;
		border-color: #7cfc00;
	}
	.sliders {
		display: flex;
		gap: 12px;
		justify-content: center;
		flex-wrap: wrap;
	}
</style>
