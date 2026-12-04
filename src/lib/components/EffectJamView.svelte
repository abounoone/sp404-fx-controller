<!-- src/lib/components/EffectJamView.svelte -->
<script lang="ts">
	import type { BusState, CtrlValues } from '#lib/stores/busState.svelte.ts';
	import { effectsForChannel, groupForChannel } from '#lib/effects-data.ts';
	import { labelsFor, type LabelOverrides } from '#lib/param-labels.ts';
	import EffectPad from './EffectPad.svelte';
	import FrequencyVisualizer from './FrequencyVisualizer.svelte';

	let {
		channel,
		state,
		labelOverrides,
		onselecteffect,
		ontoggleefx,
		onpadctrlchange
	}: {
		channel: number;
		state: BusState;
		labelOverrides: LabelOverrides;
		onselecteffect: (index: number) => void;
		ontoggleefx: () => void;
		onpadctrlchange: (effectIndex: number, ctrlIndex: number, value: number) => void;
	} = $props();

	let effects = $derived(effectsForChannel(channel));
	let group = $derived(groupForChannel(channel));
	let effectName = $derived(effects[state.effectIndex] ?? 'Off');
	let quickEffects = $derived.by(() => {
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
		return preferred
			.map((item) => ({ ...item, index: effects.indexOf(item.lookup) }))
			.filter((item) => item.index >= 0);
	});

	const groupLabel = $derived(
		group === 'bus12' ? 'BUS 1 / 2' : group === 'bus34' ? 'BUS 3 / 4' : 'INPUT FX'
	);

	const zeroCtrl: CtrlValues = [0, 0, 0, 0, 0, 0];

	function valuesForEffect(effectIndex: number): CtrlValues {
		return state.ctrlByEffect[effectIndex] ?? zeroCtrl;
	}

	function labelsForEffect(effectName: string): string[] {
		return labelsFor(String(channel), effectName, labelOverrides);
	}

	function toggleFromTouch(event: PointerEvent): void {
		if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
		event.preventDefault();
		ontoggleefx();
	}
</script>

<div class="jam-view {group}">
	<div class="jam-heading">
		<div>
			<p class="kicker">LIVE EFFECT CONTROL · {groupLabel}</p>
			<h1>{effectName}</h1>
		</div>
		<div class="active-readout" aria-live="polite">
			<span class="readout-dot" class:on={state.efxOn}></span>
			<span>{state.efxOn ? 'ACTIVE' : 'BYPASSED'}</span>
		</div>
	</div>

	<FrequencyVisualizer values={state.ctrl} />

	<section class="performance-panel" aria-label="Performance effects">
		<div class="panel-label"><span>PERFORMANCE BANK</span><span>{quickEffects.length} pads</span></div>
		<div class="quick-grid">
			{#each quickEffects as item (item.lookup)}
				<EffectPad
					name={item.label}
					index={item.index}
					selected={item.index === state.effectIndex}
					labels={labelsForEffect(item.lookup)}
					values={valuesForEffect(item.index)}
					onselect={() => onselecteffect(item.index)}
					onchange={onpadctrlchange}
				/>
			{/each}
		</div>
		<div class="efx-switch" class:on={state.efxOn} role="group" aria-label="Touch to toggle EFX" onpointerdown={toggleFromTouch}>
			<span class="switch-led"></span>
			EFX {state.efxOn ? 'ON' : 'OFF'}
		</div>
	</section>

	<section class="catalog-panel" aria-label="All effects">
		<div class="panel-label"><span>LIVE EFFECT PAD MATRIX</span><span>{effects.length} touch pads</span></div>
		<div class="effect-grid">
			{#each effects as name, index (index)}
				<EffectPad
					{name}
					{index}
					selected={index === state.effectIndex}
					labels={labelsForEffect(name)}
					values={valuesForEffect(index)}
					onselect={() => onselecteffect(index)}
					onchange={onpadctrlchange}
				/>
			{/each}
		</div>
	</section>
</div>

<style>
	.jam-view {
		--accent: #f4ca28;
		--accent-soft: rgba(244, 202, 40, 0.18);
		--pad-fill: rgba(115, 77, 29, 0.46);
		max-width: 1120px;
		margin: 0 auto;
		min-height: calc(100dvh - 82px);
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 28px 24px 44px;
		box-sizing: border-box;
	}
	.jam-view.bus34 { --accent: #62d936; --accent-soft: rgba(98, 217, 54, 0.17); --pad-fill: rgba(37, 89, 32, 0.48); }
	.jam-view.input { --accent: #68b7ff; --accent-soft: rgba(104, 183, 255, 0.17); --pad-fill: rgba(31, 76, 110, 0.48); }
	.jam-heading {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 20px;
		padding: 0 2px 6px;
	}
	.kicker, .panel-label, .active-readout, .catalog-index, .pad-index {
		font-family: 'SFMono-Regular', Consolas, monospace;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.kicker {
		margin: 0 0 8px;
		color: #957d76;
		font-size: 0.66rem;
		font-weight: 700;
	}
	h1 {
		margin: 0;
		font-size: clamp(1.7rem, 5vw, 2.8rem);
		font-weight: 800;
		letter-spacing: -0.05em;
		color: #f9eee8;
	}
	.active-readout {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 9px 12px;
		border: 1px solid rgba(255,255,255,0.12);
		border-radius: 999px;
		color: #a7928b;
		font-size: 0.62rem;
		font-weight: 700;
		white-space: nowrap;
	}
	.readout-dot, .switch-led {
		display: inline-block;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: #6a5650;
	}
	.readout-dot.on, .switch-led { background: var(--accent); box-shadow: 0 0 12px var(--accent); }
	.performance-panel, .control-panel, .catalog-panel {
		background: rgba(48, 28, 25, 0.74);
		border: 1px solid rgba(255, 234, 224, 0.12);
		border-radius: 18px;
		padding: 14px;
		box-shadow: 0 18px 50px rgba(0,0,0,0.13);
	}
	.panel-label {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		margin: 0 2px 12px;
		color: #9f8981;
		font-size: 0.62rem;
		font-weight: 800;
	}
	.panel-label span:last-child { color: #735f59; }
	.quick-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
	}
	.efx-switch {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		margin-top: 12px;
		padding: 10px 14px;
		border: 1px solid rgba(255,255,255,0.16);
		border-radius: 12px;
		background: rgba(31, 19, 17, 0.75);
		color: #8e7c75;
		font: 800 0.7rem/1 'SFMono-Regular', Consolas, monospace;
		letter-spacing: 0.08em;
		transition: background 160ms ease, color 160ms ease, border-color 160ms ease;
	}
	.efx-switch .switch-led { box-shadow: none; }
	.efx-switch.on { color: var(--accent); border-color: var(--accent); background: var(--accent-soft); }
	.control-panel { background: rgba(34, 24, 22, 0.92); }
	.catalog-panel { background: rgba(37, 24, 22, 0.6); }
	.effect-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
		max-height: 360px;
		overflow-y: auto;
		padding-right: 4px;
	}
	.efx-switch { cursor: none; touch-action: none; user-select: none; }
	@media (max-width: 700px) {
		.jam-view { gap: 8px; padding: 10px 8px 24px; }
		.jam-heading { align-items: center; gap: 8px; padding-bottom: 2px; }
		.kicker { margin-bottom: 4px; font-size: 0.52rem; }
		h1 { font-size: clamp(1.35rem, 7vw, 1.75rem); }
		.active-readout { gap: 5px; padding: 7px 8px; font-size: 0.52rem; }
		.readout-dot { width: 6px; height: 6px; }
		.performance-panel { display: flex; align-items: center; justify-content: flex-end; min-height: 36px; padding: 0; border: 0; background: transparent; box-shadow: none; }
		.performance-panel > .panel-label, .performance-panel > .quick-grid { display: none; }
		.efx-switch { margin-top: 0; padding: 8px 10px; font-size: 0.58rem; }
		.catalog-panel { padding: 8px; border-radius: 13px; }
		.catalog-panel .panel-label { margin: 0 1px 7px; font-size: 0.52rem; }
		.effect-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; max-height: none; overflow: visible; padding-right: 0; }
	}
</style>
