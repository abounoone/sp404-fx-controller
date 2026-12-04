<!-- src/lib/components/Knob.svelte -->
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

	let dragging = $state(false);
	let startY = 0;
	let startValue = 0;

	function angleFor(v: number): number {
		return -135 + (v / 127) * 270;
	}

	function onPointerDown(e: PointerEvent) {
		if (e.pointerType !== 'touch' && e.pointerType !== 'pen' && e.pointerType !== 'mouse') return;
		e.preventDefault();
		dragging = true;
		startY = e.clientY;
		startValue = value;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}

	function onPointerMove(e: PointerEvent) {
		if (!dragging || (e.pointerType !== 'touch' && e.pointerType !== 'pen' && e.pointerType !== 'mouse')) return;
		e.preventDefault();
		const delta = startY - e.clientY;
		const next = Math.max(0, Math.min(127, Math.round(startValue + delta)));
		onchange(next);
	}

	function onPointerUp() {
		dragging = false;
	}

</script>

<div class="knob">
	<div
		class="knob-dial"
		role="group"
		aria-label={label}
		onpointerdown={onPointerDown}
		onpointermove={onPointerMove}
		onpointerup={onPointerUp}
		onpointercancel={onPointerUp}
	>
		<div class="knob-pointer" style={`transform: rotate(${angleFor(value)}deg)`}></div>
	</div>
	<span class="knob-label">{label}</span>
	<span class="knob-value">{value}</span>
</div>

<style>
	.knob {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		user-select: none;
	}
	.knob-dial {
		width: 56px;
		height: 56px;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 35%, #2a2a2a, #111);
		border: 1px solid #444;
		position: relative;
		touch-action: none;
		cursor: none;
	}
	@media (pointer: fine) { .knob-dial { cursor: ns-resize; } }
	.knob-pointer {
		position: absolute;
		top: 4px;
		left: 50%;
		width: 2px;
		height: 22px;
		background: #e879f9;
		transform-origin: 50% 24px;
		margin-left: -1px;
	}
	.knob-label {
		font-size: 0.65rem;
		text-transform: uppercase;
		letter-spacing: 0.03em;
		color: #ccc;
		text-align: center;
	}
	.knob-value {
		font-size: 0.75rem;
		font-variant-numeric: tabular-nums;
		color: #888;
	}
</style>
