<!-- src/lib/components/Slider.svelte -->
<script lang="ts">
	let {
		label,
		value,
		onchange
	}: {
		label: string;
		value: number;
		onchange: (value: number) => void;
	} = $props();
</script>

<div class="slider">
	<span class="slider-label" title={label}>{label}</span>
	<input
		type="range"
		min="0"
		max="127"
		{value}
		aria-label={label}
		oninput={(e) => onchange(Number((e.target as HTMLInputElement).value))}
	/>
	<span class="slider-value">{value}</span>
</div>

<style>
	.slider {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 7px;
		min-width: 0;
	}
	input[type='range'] {
		writing-mode: vertical-lr;
		direction: rtl;
		width: 34px;
		height: clamp(132px, 22vw, 190px);
		accent-color: var(--accent, #f4ca28);
		cursor: ns-resize;
	}
	.slider-label {
		max-width: 72px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font: 700 0.62rem/1.1 'SFMono-Regular', Consolas, monospace;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: #b7a59d;
	}
	.slider-value {
		font: 800 0.72rem/1 'SFMono-Regular', Consolas, monospace;
		font-variant-numeric: tabular-nums;
		color: var(--accent, #f4ca28);
	}
</style>
