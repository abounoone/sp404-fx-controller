<!-- src/lib/components/MixerView.svelte -->
<script lang="ts">
	import type { BusState } from '#lib/stores/busState.svelte.ts';
	import { effectsForChannel } from '#lib/effects-data.ts';
	import { labelsFor, type LabelOverrides } from '#lib/param-labels.ts';
	import Knob from './Knob.svelte';

	let {
		channel,
		state,
		labelOverrides,
		onselecteffect,
		onctrlchange
	}: {
		channel: number;
		state: BusState;
		labelOverrides: LabelOverrides;
		onselecteffect: (index: number) => void;
		onctrlchange: (ctrlIndex: number, value: number) => void;
	} = $props();

	let effects = $derived(effectsForChannel(channel));
	let effectName = $derived(effects[state.effectIndex] ?? 'Off');
	let labels = $derived(labelsFor(String(channel), effectName, labelOverrides));
</script>

<div class="mixer-view">
	<ul class="effect-list">
		{#each effects as name, index (index)}
			<li>
				<button
					class:selected={index === state.effectIndex}
					aria-pressed={index === state.effectIndex}
					onclick={() => onselecteffect(index)}
				>
					{name}
				</button>
			</li>
		{/each}
	</ul>

	<div class="knob-grid">
		{#each labels as label, i (i)}
			<Knob {label} value={state.ctrl[i]} onchange={(v) => onctrlchange(i, v)} />
		{/each}
	</div>
</div>

<style>
	.mixer-view {
		display: flex;
		gap: 16px;
		padding: 12px;
	}
	.effect-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 4px;
		max-height: 60vh;
		overflow-y: auto;
		flex: 1;
	}
	.effect-list button {
		width: 100%;
		text-align: left;
		background: #1a1a1a;
		color: #ccc;
		border: 1px solid #333;
		border-radius: 6px;
		padding: 8px;
	}
	.effect-list button.selected {
		background: #3a1a3a;
		color: #e879f9;
		border-color: #e879f9;
	}
	.knob-grid {
		flex: 1;
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 16px;
		align-content: start;
	}
</style>
