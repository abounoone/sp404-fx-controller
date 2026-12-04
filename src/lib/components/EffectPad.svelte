<script lang="ts">
	import { mapTouchToControls } from '#lib/touch-gesture.ts';

	type Point = { x: number; y: number };

	let {
		name,
		index,
		selected,
		values,
		labels,
		density = 'normal',
		onselect,
		onchange,
		onstart = () => {},
		onend = () => {}
	}: {
		name: string;
		index: number;
		selected: boolean;
		values: [number, number, number, number, number, number];
		labels: string[];
		density?: 'normal' | 'compact';
		onselect: () => void;
		onchange: (effectIndex: number, ctrlIndex: number, value: number) => void;
		onstart?: () => void;
		onend?: () => void;
	} = $props();

	let pad = $state<HTMLDivElement | null>(null);
	let active = $state(false);
	let touch = $state({ x: 50, y: 50, pressure: 0.5, speed: 0 });
	let pointers = new Map<number, Point>();
	let pointerCount = 0;
	let lastPoint: (Point & { time: number }) | null = null;
	let pendingEvent: PointerEvent | null = null;
	let frame = 0;

	function isTouchPointer(event: PointerEvent): boolean {
		return event.pointerType === 'touch' || event.pointerType === 'pen';
	}

	function pointFor(event: PointerEvent): Point {
		const bounds = pad?.getBoundingClientRect();
		if (!bounds) return { x: 0, y: 0 };
		return {
			x: Math.max(0, Math.min(bounds.width, event.clientX - bounds.left)),
			y: Math.max(0, Math.min(bounds.height, event.clientY - bounds.top))
		};
	}

	function process(event: PointerEvent): void {
		if (!pad || !pointers.has(event.pointerId)) return;
		const bounds = pad.getBoundingClientRect();
		const point = pointFor(event);
		pointers.set(event.pointerId, point);
		const allPoints = [...pointers.values()];
		const pointerCountChanged = allPoints.length !== pointerCount;
		if (pointerCountChanged) lastPoint = null;
		pointerCount = allPoints.length;
		const center = allPoints.reduce(
			(total, item) => ({
				x: total.x + item.x / allPoints.length,
				y: total.y + item.y / allPoints.length
			}),
			{ x: 0, y: 0 }
		);
		const now = performance.now();
		const deltaX = lastPoint ? center.x - lastPoint.x : 0;
		const deltaY = lastPoint ? center.y - lastPoint.y : 0;
		const elapsed = lastPoint ? Math.max(1, now - lastPoint.time) : 16;
		const hasMotion = lastPoint !== null && !pointerCountChanged;
		const mapped = mapTouchToControls({
			x: center.x,
			y: center.y,
			width: bounds.width,
			height: bounds.height,
			angle: hasMotion ? Math.atan2(deltaY, deltaX) : -Math.PI,
			speed: Math.min(2, Math.hypot(deltaX, deltaY) / elapsed),
			pressure: event.pressure > 0 ? event.pressure : 0.5,
			distance:
				allPoints.length > 1
					? Math.hypot(allPoints[0].x - allPoints[1].x, allPoints[0].y - allPoints[1].y)
					: 0
		});

		mapped.forEach((value, ctrlIndex) => {
			if (!hasMotion && (ctrlIndex === 2 || ctrlIndex === 3)) return;
			if (value !== values[ctrlIndex]) onchange(index, ctrlIndex, value);
		});
		touch = {
			x: (center.x / bounds.width) * 100,
			y: (center.y / bounds.height) * 100,
			pressure: event.pressure > 0 ? event.pressure : 0.5,
			speed: Math.min(2, Math.hypot(deltaX, deltaY) / elapsed)
		};
		lastPoint = { ...center, time: now };
	}

	function schedule(event: PointerEvent): void {
		pendingEvent = event;
		if (frame) return;
		frame = requestAnimationFrame(() => {
			frame = 0;
			if (pendingEvent) process(pendingEvent);
		});
	}

	function start(event: PointerEvent): void {
		if (!isTouchPointer(event) || !pad) return;
		event.preventDefault();
		onselect();
		onstart();
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		active = true;
		lastPoint = null;
		pointers.set(event.pointerId, pointFor(event));
		schedule(event);
	}

	function move(event: PointerEvent): void {
		if (!active || !isTouchPointer(event)) return;
		event.preventDefault();
		schedule(event);
	}

	function end(event: PointerEvent): void {
		if (!isTouchPointer(event)) return;
		pointers.delete(event.pointerId);
		if (pendingEvent?.pointerId === event.pointerId) pendingEvent = null;
		if (pointers.size === 0) {
			active = false;
			lastPoint = null;
			pointerCount = 0;
			touch = { ...touch, speed: 0 };
			onend();
		}
	}
</script>

<article class="effect-pad" class:selected class:active class:compact={density === 'compact'} aria-label={`${name} touch effect`}>
	<div
		class="pad-surface"
		class:active
		style={`--touch-x:${touch.x}%; --touch-y:${touch.y}%; --pressure:${touch.pressure}`}
		role="group"
		aria-label={`${name}. Touch and move to control this effect`}
		bind:this={pad}
		onpointerdown={start}
		onpointermove={move}
		onpointerup={end}
		onpointercancel={end}
		onlostpointercapture={end}
	>
		<div class="pad-grid" aria-hidden="true"></div>
		<span class="pad-number">{String(index).padStart(2, '0')}</span>
		<strong>{name}</strong>
		<span class="pad-axes">CTRL 1 ↔ · CTRL 2 ↕</span>
		<span class="pad-live">{active ? 'LIVE' : 'TOUCH'}</span>
		<div class="pad-orb" aria-hidden="true"><span></span></div>
	</div>
	<div class="pad-values" aria-hidden="true">
		{#each values as value, ctrlIndex (ctrlIndex)}
			<span><small>{labels[ctrlIndex]}</small>{value}</span>
		{/each}
	</div>
</article>

<style>
	.effect-pad { min-width: 0; display: flex; flex-direction: column; gap: 5px; }
	.pad-surface {
		position: relative;
		min-height: 122px;
		overflow: hidden;
		padding: 12px;
		box-sizing: border-box;
		border: 1px solid color-mix(in srgb, var(--accent) 42%, transparent);
		border-radius: 38% 62% 48% 52% / 56% 42% 58% 44%;
		background:
			radial-gradient(circle at var(--touch-x) var(--touch-y), rgba(235, 255, 224, 0.23), transparent 19%),
			radial-gradient(ellipse at 18% 120%, var(--accent-soft), transparent 58%),
			linear-gradient(145deg, rgba(255,255,255,0.08), transparent 38%),
			var(--pad-fill, rgba(25, 82, 57, 0.46));
		color: #e7d29a;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		cursor: none;
		animation: pad-breathe 5.5s ease-in-out infinite alternate;
		transition: transform 120ms ease, border-color 150ms ease, box-shadow 150ms ease, border-radius 320ms ease;
	}
	.pad-surface:hover, .pad-surface.active { border-color: var(--accent); box-shadow: 0 0 22px var(--accent-soft), 0 0 58px color-mix(in srgb, var(--accent) 18%, transparent); border-radius: 54% 46% 58% 42% / 42% 57% 43% 58%; }
	.pad-surface:active { transform: scale(0.98); }
	.effect-pad.selected .pad-surface { border-color: var(--accent); color: var(--accent); }
	.effect-pad.selected .pad-surface:not(.active) { box-shadow: inset 0 0 0 1px var(--accent-soft); }
	.pad-grid {
		position: absolute;
		inset: 0;
		background-image: radial-gradient(circle, rgba(214,255,222,0.16) 1px, transparent 1px);
		background-size: 17px 17px;
		mask-image: radial-gradient(ellipse at center, black 12%, transparent 78%);
		transform: rotate(-4deg) scale(1.05);
	}
	.pad-number, .pad-axes, .pad-live, .pad-values {
		font: 700 0.55rem/1 'SFMono-Regular', Consolas, monospace;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.pad-number, .pad-axes, .pad-live, .pad-surface strong { position: relative; z-index: 1; }
	.pad-number { opacity: 0.62; }
	.pad-surface strong { display: block; max-width: 90%; margin-top: 21px; color: inherit; font-size: 0.86rem; }
	.pad-axes { position: absolute; left: 12px; bottom: 12px; opacity: 0.66; }
	.pad-live { position: absolute; right: 12px; top: 12px; color: var(--accent); opacity: 0.78; }
	.pad-orb {
		position: absolute;
		left: var(--touch-x);
		top: var(--touch-y);
		width: 28px;
		aspect-ratio: 1;
		transform: translate(-50%, -50%);
		border: 1px solid var(--accent);
		border-radius: 50%;
		background: var(--accent-soft);
		box-shadow: 0 0 calc(8px + var(--pressure) * 12px) var(--accent);
		transition: left 70ms linear, top 70ms linear;
	}
	.pad-orb span { position: absolute; inset: 8px; border: 1px solid rgba(255,255,255,0.65); border-radius: 50%; }
	.pad-values { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 3px; padding-inline: 3px; color: #806a61; }
	.pad-values span { display: flex; flex-direction: column; gap: 2px; min-width: 0; overflow: hidden; font-size: 0.62rem; text-align: center; }
	.pad-values small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #735f59; font-size: 0.42rem; }
	.effect-pad.selected .pad-values { color: var(--accent); }
	@media (max-width: 700px) {
		.effect-pad { gap: 2px; }
		.pad-surface { min-height: 76px; height: 76px; padding: 7px; border-radius: 9px; }
		.pad-surface strong { max-width: 100%; margin-top: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.62rem; }
		.pad-number, .pad-axes, .pad-live { font-size: 0.42rem; }
		.pad-axes { left: 7px; bottom: 7px; }
		.pad-live { right: 7px; top: 7px; }
		.pad-orb { width: 20px; }
		.pad-orb span { inset: 6px; }
		.pad-values { gap: 1px; padding-inline: 0; }
		.pad-values span { gap: 1px; font-size: 0.48rem; }
		.pad-values small { font-size: 0.32rem; }
	}
	.effect-pad.compact { gap: 2px; }
	.effect-pad.compact .pad-surface { min-height: 64px; height: 64px; padding: 6px; border-radius: 12px 16px 10px 15px; animation: none; }
	.effect-pad.compact.active .pad-surface { animation: pad-breathe 2.8s ease-in-out infinite alternate; }
	.effect-pad.compact .pad-surface strong { max-width: 100%; margin-top: 9px; font-size: 0.62rem; }
	.effect-pad.compact .pad-number, .effect-pad.compact .pad-axes, .effect-pad.compact .pad-live { font-size: 0.36rem; }
	.effect-pad.compact .pad-axes { left: 6px; bottom: 6px; }
	.effect-pad.compact .pad-live { right: 6px; top: 6px; }
	.effect-pad.compact .pad-orb { width: 16px; }
	.effect-pad.compact .pad-orb span { inset: 5px; }
	.effect-pad.compact .pad-values { gap: 0; padding-inline: 0; }
	.effect-pad.compact .pad-values span { gap: 1px; font-size: 0.4rem; }
	.effect-pad.compact .pad-values small { font-size: 0.3rem; }
	@keyframes pad-breathe { from { transform: translateY(0) scale(0.995); } to { transform: translateY(-1px) scale(1.008); } }
	@media (prefers-reduced-motion: reduce) { .pad-surface { animation: none; } }
</style>
