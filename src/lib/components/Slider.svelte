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
	<span class="slider-label">{label}</span>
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
		gap: 6px;
	}
	input[type='range'] {
		writing-mode: vertical-lr;
		direction: rtl;
		width: 36px;
		height: 160px;
		accent-color: #ffb74d;
	}
	.slider-label {
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: #ccc;
	}
	.slider-value {
		font-size: 0.75rem;
		font-variant-numeric: tabular-nums;
		color: #888;
	}
</style>
