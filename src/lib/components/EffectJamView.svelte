<!-- src/lib/components/EffectJamView.svelte -->
<script lang="ts">
	import type { BusState, CtrlValues } from '#lib/stores/busState.svelte.ts';
	import { effectsForChannel, groupForChannel, performanceEffectsForChannel } from '#lib/effects-data.ts';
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
	let quickEffects = $derived(
		performanceEffectsForChannel(channel).map((item) => ({ ...item, index: effects.indexOf(item.lookup) }))
	);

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
		if (event.pointerType !== 'touch' && event.pointerType !== 'pen' && event.pointerType !== 'mouse') return;
		event.preventDefault();
		ontoggleefx();
	}
</script>

<div class="jam-view {group}">
	<div class="jam-heading">
		<div>
			<p class="kicker">SOUND PAINTING · {groupLabel}</p>
			<h1>{effectName}</h1>
		</div>
		<div class="active-readout" aria-live="polite">
			<span class="readout-dot" class:on={state.efxOn}></span>
			<span>{state.efxOn ? 'ACTIVE' : 'BYPASSED'}</span>
		</div>
	</div>

	<FrequencyVisualizer values={state.ctrl} />

	<section class="performance-panel" aria-label="Performance effects">
		<div class="panel-label"><span>BRUSH TRAY</span><span>{quickEffects.length} swatches</span></div>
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
		<div class="panel-label"><span>PAINT BOARD</span><span>{effects.length} swatches</span></div>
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
		--accent: #ef5a3c;
		--accent-soft: rgba(239, 90, 60, 0.18);
		max-width: 1120px;
		margin: 0 auto;
		min-height: calc(100dvh - 82px);
		display: flex;
		flex-direction: column;
		gap: 18px;
		padding: 28px 24px 44px;
		box-sizing: border-box;
		background: radial-gradient(circle at 4% 12%, rgba(239,108,89,0.1), transparent 25%);
	}
	.jam-view.bus34 { --accent: #4e9d51; --accent-soft: rgba(78,157,81,0.14); background: radial-gradient(circle at 4% 12%, rgba(78,157,81,0.1), transparent 25%); }
	.jam-view.input { --accent: #3d9caf; --accent-soft: rgba(61,156,175,0.14); background: radial-gradient(circle at 4% 12%, rgba(61,156,175,0.1), transparent 25%); }
	.jam-heading {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 20px;
		padding: 8px 2px 4px;
	}
	.kicker, .panel-label, .active-readout, .catalog-index, .pad-index {
		font-family: 'SFMono-Regular', Consolas, monospace;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.kicker {
		margin: 0 0 8px;
		color: #806d5d;
		font-size: 0.66rem;
		font-weight: 700;
	}
	h1 {
		margin: 0;
		font-size: clamp(1.7rem, 5vw, 2.8rem);
		font-family: 'Iowan Old Style', 'Palatino Linotype', Georgia, serif;
		font-weight: 600;
		letter-spacing: -0.05em;
		color: #241f1a;
	}
	.active-readout {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 9px 12px;
		border: 1px solid rgba(74,65,59,0.14);
		border-radius: 999px;
		color: #756a63;
		background: rgba(255,255,255,0.48);
		font-size: 0.62rem;
		font-weight: 700;
		white-space: nowrap;
	}
	.readout-dot, .switch-led {
		display: inline-block;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: #c5bdb6;
	}
	.readout-dot.on, .switch-led { background: var(--accent); box-shadow: 0 0 12px var(--accent); }
	.performance-panel, .control-panel, .catalog-panel {
		background: transparent;
		border: 0;
		border-radius: 0;
		padding: 4px 0;
		box-shadow: none;
	}
	.panel-label {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		margin: 0 2px 12px;
		color: #8a817a;
		font-size: 0.62rem;
		font-weight: 800;
	}
	.panel-label span:last-child { color: #aaa09a; }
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
		border-radius: 999px;
		border: 1px solid rgba(74,65,59,0.14);
		background: rgba(255,255,255,0.68);
		color: #756a63;
		font: 800 0.7rem/1 'SFMono-Regular', Consolas, monospace;
		letter-spacing: 0.08em;
		box-shadow: 0 7px 18px rgba(62,49,42,0.1);
		transition: background 160ms ease, color 160ms ease, border-color 160ms ease;
	}
	.efx-switch .switch-led { box-shadow: none; }
	.efx-switch.on { color: #fffaf7; border-color: transparent; background: var(--accent); box-shadow: 0 8px 20px color-mix(in srgb, var(--accent) 28%, transparent); }
	.control-panel { background: transparent; }
	.catalog-panel { background: transparent; }
	.effect-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
		max-height: 360px;
		overflow-y: auto;
		padding-right: 4px;
	}
	.efx-switch { cursor: none; touch-action: none; user-select: none; }
	@media (pointer: fine) { .efx-switch { cursor: pointer; } }
	@media (max-width: 700px) {
		.jam-view { gap: 10px; padding: 10px 8px 24px; }
		.jam-heading { align-items: center; gap: 8px; padding-bottom: 2px; }
		.kicker { margin-bottom: 4px; font-size: 0.52rem; }
		h1 { font-size: clamp(1.35rem, 7vw, 1.75rem); }
		.active-readout { gap: 5px; padding: 7px 8px; font-size: 0.52rem; }
		.readout-dot { width: 6px; height: 6px; }
		.performance-panel { display: flex; align-items: center; justify-content: flex-end; min-height: 36px; padding: 0; border: 0; background: transparent; box-shadow: none; }
		.performance-panel > .panel-label, .performance-panel > .quick-grid { display: none; }
		.efx-switch { margin-top: 0; padding: 8px 10px; font-size: 0.58rem; }
		.catalog-panel { padding: 8px; border-radius: 13px; }
		.catalog-panel .panel-label { margin: 0 1px 7px; font-size: 0.5rem; }
		.effect-grid { grid-template-columns: repeat(auto-fit, minmax(128px, 1fr)); gap: 5px; max-height: none; overflow: visible; padding-right: 0; }
	}
</style>
