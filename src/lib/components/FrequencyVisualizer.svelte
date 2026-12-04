<script lang="ts">
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import type { CtrlValues } from '#lib/stores/busState.svelte.ts';
	import { readFrequencyBands, type FrequencyBands } from '#lib/frequency-bands.ts';

	let { values }: { values: CtrlValues } = $props();

	type Palette = { name: string; core: string; hot: string; cool: string; background: string };

	const palettes: Palette[] = [
		{ name: 'AMBER ORBIT', core: '#f4ca28', hot: '#fff3a1', cool: '#8f571f', background: '#241715' },
		{ name: 'ACID GARDEN', core: '#62d936', hot: '#d7ff9a', cool: '#1d7136', background: '#142017' },
		{ name: 'BLUE PRESSURE', core: '#68b7ff', hot: '#d5efff', cool: '#275c91', background: '#141d29' },
		{ name: 'RED CIRCUIT', core: '#ff6f61', hot: '#ffd0a8', cool: '#7c2535', background: '#281719' }
	];

	let host = $state<HTMLDivElement | null>(null);
	let paletteIndex = $state(0);
	let audioActive = $state(false);
	let audioError = $state<string | null>(null);
	let bands = $state<FrequencyBands>({ low: 0, mid: 0, high: 0 });
	let analyser: AnalyserNode | null = null;
	let audioContext: AudioContext | null = null;
	let audioStream: MediaStream | null = null;
	let audioSource: MediaStreamAudioSourceNode | null = null;

	const palette = $derived(palettes[paletteIndex]);

	function runTouchAction(event: PointerEvent, action: () => void): void {
		if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
		event.preventDefault();
		action();
	}

	function randomize(): void {
		paletteIndex = (paletteIndex + 1) % palettes.length;
	}

	async function toggleAudio(): Promise<void> {
		if (audioActive) {
			audioStream?.getTracks().forEach((track) => track.stop());
			audioSource?.disconnect();
			analyser?.disconnect();
			await audioContext?.close();
			audioStream = null;
			audioSource = null;
			analyser = null;
			audioContext = null;
			audioActive = false;
			return;
		}

		try {
			audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
			audioContext = new AudioContext();
			analyser = audioContext.createAnalyser();
			analyser.fftSize = 256;
			analyser.smoothingTimeConstant = 0.78;
			audioSource = audioContext.createMediaStreamSource(audioStream);
			audioSource.connect(analyser);
			audioActive = true;
			audioError = null;
		} catch {
			audioError = 'AUDIO LINK BLOCKED';
			audioActive = false;
		}
	}

	onMount(() => {
		if (!host) return;
		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
		camera.position.z = 8;
		const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
		renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
		host.appendChild(renderer.domElement);
		renderer.domElement.setAttribute('aria-hidden', 'true');

		const stage = new THREE.Group();
		stage.rotation.x = -0.22;
		scene.add(stage);

		const coreMaterial = new THREE.MeshBasicMaterial({ color: palette.core, wireframe: true, transparent: true, opacity: 0.92 });
		const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 2), coreMaterial);
		stage.add(core);

		const ringMaterial = new THREE.MeshBasicMaterial({ color: palette.hot, wireframe: true, transparent: true, opacity: 0.64 });
		const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.018, 8, 96), ringMaterial);
		ring.rotation.x = Math.PI / 2;
		stage.add(ring);

		const particlePositions = new Float32Array(360 * 3);
		for (let index = 0; index < particlePositions.length; index += 3) {
			const radius = 2.2 + ((index / 3) % 12) * 0.08;
			const angle = (index / 3) * 0.42;
			particlePositions[index] = Math.cos(angle) * radius;
			particlePositions[index + 1] = Math.sin(angle * 1.7) * radius * 0.5;
			particlePositions[index + 2] = Math.sin(angle) * radius;
		}
		const particleGeometry = new THREE.BufferGeometry();
		particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
		const particleMaterial = new THREE.PointsMaterial({ color: palette.cool, size: 0.045, transparent: true, opacity: 0.72 });
		const particles = new THREE.Points(particleGeometry, particleMaterial);
		stage.add(particles);

		const frequencyData = new Uint8Array(128);
		let frame = 0;
		let disposed = false;

		function resize(): void {
			if (!host) return;
			const width = Math.max(1, host.clientWidth);
			const height = Math.max(1, host.clientHeight);
			renderer.setSize(width, height, false);
			camera.aspect = width / height;
			camera.updateProjectionMatrix();
		}

		function animate(time: number): void {
			if (disposed) return;
			frame = requestAnimationFrame(animate);
			resize();
			const measured = analyser
				? (analyser.getByteFrequencyData(frequencyData), readFrequencyBands(frequencyData))
				: {
						low: values[0] / 127,
						mid: values[1] / 127,
						high: Math.max(values[2], values[4]) / 127
					};
			bands = measured;

			const low = measured.low;
			const mid = measured.mid;
			const high = measured.high;
			coreMaterial.color.set(palette.core);
			ringMaterial.color.set(palette.hot);
			particleMaterial.color.set(palette.cool);
			const pulse = 1 + low * 1.35;
			core.scale.setScalar(pulse);
			core.rotation.x += 0.002 + mid * 0.018;
			core.rotation.y += 0.004 + high * 0.026;
			ring.scale.setScalar(1 + mid * 0.82);
			ring.rotation.z += 0.003 + high * 0.02;
			particles.rotation.y -= 0.001 + low * 0.008;
			particles.rotation.x += 0.0004 + high * 0.006;
			particleMaterial.size = 0.04 + high * 0.1;
			stage.rotation.z = Math.sin(time * 0.00025) * 0.08 + mid * 0.12;
			renderer.render(scene, camera);
		}

		resize();
		frame = requestAnimationFrame(animate);
		window.addEventListener('resize', resize);

		return () => {
			disposed = true;
			cancelAnimationFrame(frame);
			window.removeEventListener('resize', resize);
			core.geometry.dispose();
			coreMaterial.dispose();
			ring.geometry.dispose();
			ringMaterial.dispose();
			particleGeometry.dispose();
			particleMaterial.dispose();
			renderer.dispose();
			audioStream?.getTracks().forEach((track) => track.stop());
		};
	});
</script>

<section class="visual-panel" aria-label="Frequency reactive 3D visualizer">
	<div class="visual-header">
		<div>
			<p class="visual-kicker">FREQUENCY VISUALS</p>
			<strong>{palette.name}</strong>
		</div>
		<div class="visual-actions">
			<button type="button" class:linked={audioActive} onpointerdown={(event) => runTouchAction(event, toggleAudio)}>
				{audioActive ? 'AUDIO LINKED' : 'AUDIO LINK'}
			</button>
			<button type="button" onpointerdown={(event) => runTouchAction(event, randomize)}>RANDOMIZE</button>
		</div>
	</div>
	<div class="visual-stage" bind:this={host} style={`--visual-bg:${palette.background}; --visual-accent:${palette.core}`}>
		<div class="visual-hud" aria-hidden="true">
			<span>LOW <b>{Math.round(bands.low * 100)}</b></span>
			<span>MID <b>{Math.round(bands.mid * 100)}</b></span>
			<span>HIGH <b>{Math.round(bands.high * 100)}</b></span>
		</div>
		<div class="visual-mode">{audioActive ? 'MIC SPECTRUM' : 'CTRL SPECTRUM'}</div>
	</div>
	{#if audioError}<p class="visual-error" role="status">{audioError} · TAP AUDIO LINK TO RETRY</p>{/if}
</section>

<style>
	.visual-panel { padding: 14px; border: 1px solid rgba(255,255,255,0.12); border-radius: 18px; background: rgba(26, 19, 19, 0.94); box-shadow: 0 18px 50px rgba(0,0,0,0.16); }
	.visual-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 2px 10px; }
	.visual-kicker { margin: 0 0 5px; color: #947f78; font: 700 0.6rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.08em; }
	.visual-header strong { color: var(--accent); font: 800 0.76rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.06em; }
	.visual-actions { display: flex; gap: 6px; }
	.visual-actions button { min-height: 34px; padding: 7px 10px; border: 1px solid rgba(255,255,255,0.14); border-radius: 8px; background: rgba(255,255,255,0.04); color: #b7a39c; font: 800 0.58rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.06em; touch-action: manipulation; }
	.visual-actions button.linked, .visual-actions button:active { color: var(--accent); border-color: var(--accent); background: var(--accent-soft); }
	.visual-stage { position: relative; min-height: 250px; overflow: hidden; border: 1px solid rgba(255,255,255,0.1); border-radius: 13px; background: radial-gradient(circle at 50% 46%, var(--visual-accent), transparent 16%), var(--visual-bg); }
	.visual-stage :global(canvas) { display: block; width: 100%; height: 100%; opacity: 0.95; }
	.visual-hud { position: absolute; z-index: 1; inset: 12px 14px auto; display: flex; justify-content: space-between; pointer-events: none; color: rgba(255,255,255,0.54); font: 700 0.56rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.08em; }
	.visual-hud b { color: var(--accent); }
	.visual-mode { position: absolute; z-index: 1; right: 14px; bottom: 12px; color: rgba(255,255,255,0.44); font: 700 0.54rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.08em; }
	.visual-error { margin: 8px 2px 0; color: #ff9a8f; font: 700 0.58rem/1.2 'SFMono-Regular', Consolas, monospace; }
	@media (max-width: 700px) {
		.visual-panel { padding: 8px; border-radius: 13px; }
		.visual-header { margin-bottom: 6px; }
		.visual-kicker { margin-bottom: 3px; font-size: 0.5rem; }
		.visual-header strong { font-size: 0.62rem; }
		.visual-actions { gap: 4px; }
		.visual-actions button { min-height: 28px; padding: 5px 7px; font-size: 0.48rem; }
		.visual-stage { min-height: 142px; border-radius: 9px; }
		.visual-hud { inset: 8px 9px auto; font-size: 0.46rem; }
		.visual-mode { right: 9px; bottom: 8px; font-size: 0.44rem; }
	}
</style>
