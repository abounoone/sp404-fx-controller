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

	function isControlPointer(event: PointerEvent): boolean {
		// MacBook trackpads arrive through Pointer Events as a mouse pointer.
		return event.pointerType === 'touch' || event.pointerType === 'pen' || event.pointerType === 'mouse';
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
		if (!isControlPointer(event) || !pad) return;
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
		if (!active || !isControlPointer(event)) return;
		event.preventDefault();
		schedule(event);
	}

	function end(event: PointerEvent): void {
		if (!isControlPointer(event)) return;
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

<article class="effect-pad" class:selected class:active class:compact={density === 'compact'} aria-label={`${name} touch and trackpad effect`}>
	<div
		class="pad-surface"
		class:active
		style={`--touch-x:${touch.x}%; --touch-y:${touch.y}%; --pressure:${touch.pressure}`}
		role="group"
		aria-label={`${name}. Touch or drag on the trackpad to control this effect`}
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
		border: 2px solid #241f1a;
		border-radius: 14px 31px 19px 27px;
		background:
			radial-gradient(circle at var(--touch-x) var(--touch-y), rgba(255,255,255,0.52), transparent 15%),
			radial-gradient(ellipse at 18% 120%, rgba(255,255,255,0.22), transparent 55%),
			linear-gradient(115deg, rgba(255,255,255,0.25), transparent 36%),
			var(--paint-color, #ef5a3c);
		color: var(--paint-text, #fffaf0);
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		cursor: none;
		animation: paint-float 6s ease-in-out infinite alternate;
		transform: rotate(var(--paint-angle, 0deg));
		transition: transform 120ms ease, box-shadow 150ms ease, border-radius 320ms ease;
	}
	.pad-surface::before, .pad-surface::after { position: absolute; content: ''; pointer-events: none; }
	.pad-surface::before {
		inset: -18px;
		background: radial-gradient(circle at 18% 20%, rgba(36,31,26,0.2) 0 2px, transparent 3px), radial-gradient(circle at 80% 75%, rgba(36,31,26,0.18) 0 1px, transparent 2px);
		background-size: 43px 37px, 29px 31px;
		mix-blend-mode: multiply;
		opacity: 0.6;
		transform: rotate(-8deg);
	}
	.pad-surface::after { left: -12%; top: 35%; width: 125%; height: 18%; background: rgba(255,255,255,0.16); filter: blur(7px); transform: rotate(-9deg); }
	.pad-surface:hover, .pad-surface.active { box-shadow: 5px 7px 0 #241f1a, 0 0 calc(18px + var(--pressure) * 22px) color-mix(in srgb, var(--paint-color) 60%, transparent); border-radius: 29px 13px 31px 17px; }
	.pad-surface:active { transform: rotate(var(--paint-angle, 0deg)) scale(0.97); }
	.effect-pad.selected .pad-surface { box-shadow: 5px 7px 0 #241f1a; }
	.pad-grid { position: absolute; inset: 0; background-image: radial-gradient(circle, rgba(255,255,255,0.26) 1px, transparent 1px); background-size: 13px 13px; mix-blend-mode: soft-light; opacity: 0.55; transform: rotate(-4deg) scale(1.08); }
	.pad-number, .pad-axes, .pad-live, .pad-values { font: 800 0.55rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.08em; text-transform: uppercase; }
	.pad-number, .pad-axes, .pad-live, .pad-surface strong { position: relative; z-index: 1; }
	.pad-number { opacity: 0.74; }
	.pad-surface strong { display: block; max-width: 90%; margin-top: 21px; color: inherit; font-size: 0.86rem; text-shadow: 1px 1px 0 rgba(36,31,26,0.2); }
	.pad-axes { position: absolute; left: 12px; bottom: 12px; opacity: 0.82; }
	.pad-live { position: absolute; right: 12px; top: 12px; color: inherit; opacity: 0.88; }
	.pad-orb { position: absolute; left: var(--touch-x); top: var(--touch-y); width: 28px; aspect-ratio: 1; transform: translate(-50%, -50%) rotate(-12deg); border: 2px solid currentColor; border-radius: 48% 52% 43% 57%; background: rgba(255,255,255,0.2); box-shadow: 3px 3px 0 rgba(36,31,26,0.34), 0 0 calc(8px + var(--pressure) * 12px) rgba(255,255,255,0.7); transition: left 70ms linear, top 70ms linear, width 100ms ease; }
	.pad-surface.active .pad-orb { width: calc(28px + var(--pressure) * 18px); }
	.pad-orb span { position: absolute; inset: 7px; border: 2px solid currentColor; border-radius: 50%; }
	.pad-values { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 3px; padding-inline: 3px; color: #5d4c40; }
	.pad-values span { display: flex; flex-direction: column; gap: 2px; min-width: 0; overflow: hidden; font-size: 0.62rem; text-align: center; }
	.pad-values small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #806d5d; font-size: 0.42rem; }
	.effect-pad.selected .pad-values { color: #241f1a; }
	:global(.bus12) .effect-pad:nth-child(4n + 2) .pad-surface { --paint-color: #f3c342; --paint-text: #241f1a; }
	:global(.bus12) .effect-pad:nth-child(4n + 3) .pad-surface { --paint-color: #2f78c4; }
	:global(.bus34) .effect-pad:nth-child(4n + 1) .pad-surface { --paint-color: #79b94b; }
	:global(.bus34) .effect-pad:nth-child(4n + 2) .pad-surface { --paint-color: #e9583d; }
	:global(.input) .effect-pad:nth-child(4n + 1) .pad-surface { --paint-color: #58b9c9; }
	:global(.input) .effect-pad:nth-child(4n + 2) .pad-surface { --paint-color: #e68a32; }
	@keyframes paint-float { from { transform: rotate(var(--paint-angle, 0deg)) translateY(0); } to { transform: rotate(calc(var(--paint-angle, 0deg) + 1deg)) translateY(-2px); } }
	@media (max-width: 700px) {
		.effect-pad { gap: 2px; }
		.pad-surface { min-height: 76px; height: 76px; padding: 7px; border-radius: 10px 17px 8px 14px; }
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
	.effect-pad.compact .pad-surface { min-height: 64px; height: 64px; padding: 6px; border-radius: 9px 15px 8px 13px; animation: none; }
	.effect-pad.compact.active .pad-surface { animation: paint-float 2.8s ease-in-out infinite alternate; }
	.effect-pad.compact .pad-surface strong { max-width: 100%; margin-top: 9px; font-size: 0.62rem; }
	.effect-pad.compact .pad-number, .effect-pad.compact .pad-axes, .effect-pad.compact .pad-live { font-size: 0.36rem; }
	.effect-pad.compact .pad-axes { left: 6px; bottom: 6px; }
	.effect-pad.compact .pad-live { right: 6px; top: 6px; }
	.effect-pad.compact .pad-orb { width: 16px; }
	.effect-pad.compact .pad-orb span { inset: 5px; }
	.effect-pad.compact .pad-values { gap: 0; padding-inline: 0; }
	.effect-pad.compact .pad-values span { gap: 1px; font-size: 0.4rem; }
	.effect-pad.compact .pad-values small { font-size: 0.3rem; }
	@media (prefers-reduced-motion: reduce) { .pad-surface { animation: none; } }
	@media (pointer: fine) { .pad-surface { cursor: crosshair; } }
</style>
