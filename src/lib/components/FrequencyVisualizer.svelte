<script lang="ts">
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import type { CtrlValues } from '#lib/stores/busState.svelte.ts';
	import { readFrequencyBands, type FrequencyBands } from '#lib/frequency-bands.ts';

	let { values }: { values: CtrlValues } = $props();

	type Palette = { name: string; core: string; hot: string; cool: string; background: string };

	const palettes: Palette[] = [
		{ name: 'MOONLIT GROVE', core: '#a7f3c1', hot: '#e8c66a', cool: '#2b8768', background: '#071b16' },
		{ name: 'BIOLUMINESCENT MOSS', core: '#8de6a8', hot: '#d7ff9a', cool: '#1e765b', background: '#09231a' },
		{ name: 'AURORA TIDE', core: '#72d9d0', hot: '#c4fff2', cool: '#287f82', background: '#071d22' },
		{ name: 'EMBER BLOOM', core: '#f0b879', hot: '#ffe6ad', cool: '#8e4935', background: '#261b16' }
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
		scene.fog = new THREE.FogExp2(palette.background, 0.055);
		scene.add(new THREE.HemisphereLight('#d7ffcf', '#13251b', 1.15));

		const stage = new THREE.Group();
		stage.rotation.x = -0.22;
		scene.add(stage);

		const coreMaterial = new THREE.MeshStandardMaterial({ color: palette.core, emissive: palette.core, emissiveIntensity: 0.32, roughness: 0.86, metalness: 0.02, flatShading: true, transparent: true, opacity: 0.94 });
		const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 2), coreMaterial);
		stage.add(core);
		const bloomMaterial = new THREE.MeshBasicMaterial({ color: palette.core, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending });
		const bloom = new THREE.Mesh(new THREE.SphereGeometry(1.35, 24, 16), bloomMaterial);
		stage.add(bloom);

		const ringMaterial = new THREE.MeshBasicMaterial({ color: palette.hot, transparent: true, opacity: 0.46 });
		const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.018, 8, 96), ringMaterial);
		ring.rotation.x = Math.PI / 2.4;
		stage.add(ring);
		const rootGroup = new THREE.Group();
		stage.add(rootGroup);
		const rootMaterial = new THREE.MeshBasicMaterial({ color: palette.cool, transparent: true, opacity: 0.52 });
		const rootGeometries: THREE.BufferGeometry[] = [];
		for (let index = 0; index < 7; index += 1) {
			const angle = (index / 7) * Math.PI * 2;
			const bend = Math.sin(index * 2.7) * 0.28;
			const points = [
				new THREE.Vector3(0, 0, 0),
				new THREE.Vector3(Math.cos(angle + bend) * 0.72, Math.sin(index * 1.4) * 0.26, Math.sin(angle + bend) * 0.72),
				new THREE.Vector3(Math.cos(angle) * 1.45, Math.sin(index * 0.9) * 0.42, Math.sin(angle) * 1.45)
			];
			const rootGeometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.022 + (index % 3) * 0.009, 5, false);
			rootGeometries.push(rootGeometry);
			rootGroup.add(new THREE.Mesh(rootGeometry, rootMaterial));
		}

		const particleCount = 300;
		const particlePositions = new Float32Array(particleCount * 3);
		const particleBase = new Float32Array(particleCount * 3);
		const particlePhase = new Float32Array(particleCount);
		const particleDrift = new Float32Array(particleCount);
		for (let index = 0; index < particleCount; index += 1) {
			const angle = index * 2.39996;
			const radius = 1.6 + (index % 17) * 0.11;
			const offset = index * 3;
			particleBase[offset] = Math.cos(angle) * radius;
			particleBase[offset + 1] = Math.sin(index * 1.91) * 1.18;
			particleBase[offset + 2] = Math.sin(angle) * radius * 0.72;
			particlePhase[index] = (index * 0.73) % (Math.PI * 2);
			particleDrift[index] = 0.04 + (index % 9) * 0.012;
			particlePositions[offset] = particleBase[offset];
			particlePositions[offset + 1] = particleBase[offset + 1];
			particlePositions[offset + 2] = particleBase[offset + 2];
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
			coreMaterial.emissive.set(palette.core);
			coreMaterial.emissiveIntensity = 0.24 + high * 1.1;
			bloomMaterial.color.set(palette.core);
			ringMaterial.color.set(palette.hot);
			rootMaterial.color.set(palette.cool);
			particleMaterial.color.set(palette.cool);
			const pulse = 1 + low * 1.35;
			core.scale.setScalar(pulse);
			bloom.scale.setScalar(1.1 + low * 0.9);
			bloomMaterial.opacity = 0.07 + low * 0.12;
			core.rotation.x = Math.sin(time * 0.00016) * 0.1 + mid * 0.08;
			core.rotation.y = Math.cos(time * 0.00011) * 0.14 + high * 0.1;
			ring.scale.setScalar(1 + mid * 0.72);
			ring.rotation.z = Math.sin(time * 0.00017) * 0.18 + high * 0.24;
			rootGroup.rotation.z = Math.sin(time * 0.00013) * 0.06 + mid * 0.08;
			rootGroup.scale.setScalar(1 + low * 0.14);
			for (let index = 0; index < particleCount; index += 1) {
				const offset = index * 3;
				const phase = particlePhase[index];
				const drift = particleDrift[index] * (1 + low * 0.8);
				particlePositions[offset] = particleBase[offset] + Math.sin(time * 0.00018 + phase) * drift;
				particlePositions[offset + 1] = particleBase[offset + 1] + Math.cos(time * 0.00014 + phase) * drift * (1 + mid);
				particlePositions[offset + 2] = particleBase[offset + 2] + Math.sin(time * 0.00012 + phase) * drift;
			}
			particleGeometry.attributes.position.needsUpdate = true;
			particleMaterial.size = 0.035 + high * 0.1;
			stage.rotation.z = Math.sin(time * 0.00012) * 0.05 + mid * 0.08;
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
			bloom.geometry.dispose();
			bloomMaterial.dispose();
			ring.geometry.dispose();
			ringMaterial.dispose();
			rootGeometries.forEach((geometry) => geometry.dispose());
			rootMaterial.dispose();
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
	.visual-panel { padding: 14px; border: 1px solid rgba(167,243,193,0.15); border-radius: 21px 14px 22px 15px; background: linear-gradient(145deg, rgba(16, 56, 44, 0.76), rgba(5, 25, 21, 0.91)); box-shadow: 0 18px 50px rgba(0,0,0,0.24), inset 0 1px rgba(214,255,222,0.08); }
	.visual-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 2px 10px; }
	.visual-kicker { margin: 0 0 5px; color: #947f78; font: 700 0.6rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.08em; }
	.visual-header strong { color: var(--accent); font: 800 0.76rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.06em; }
	.visual-actions { display: flex; gap: 6px; }
	.visual-actions button { min-height: 34px; padding: 7px 10px; border: 1px solid rgba(255,255,255,0.14); border-radius: 8px; background: rgba(255,255,255,0.04); color: #b7a39c; font: 800 0.58rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.06em; touch-action: manipulation; }
	.visual-actions button.linked, .visual-actions button:active { color: var(--accent); border-color: var(--accent); background: var(--accent-soft); }
	.visual-stage { position: relative; min-height: 250px; overflow: hidden; border: 1px solid rgba(167,243,193,0.16); border-radius: 17px 10px 19px 12px; background: radial-gradient(circle at 50% 46%, var(--visual-accent), transparent 13%), radial-gradient(ellipse at 20% 100%, rgba(85, 214, 153, 0.22), transparent 42%), radial-gradient(ellipse at 85% 0%, rgba(77, 200, 201, 0.15), transparent 36%), var(--visual-bg); }
	.visual-stage::before, .visual-stage::after { position: absolute; inset: 0; content: ''; pointer-events: none; }
	.visual-stage::before { z-index: 0; background: radial-gradient(circle at 18% 22%, rgba(214,255,222,0.42) 0 1px, transparent 2px), radial-gradient(circle at 76% 34%, rgba(214,255,222,0.28) 0 1px, transparent 2px), radial-gradient(circle at 63% 78%, rgba(214,255,222,0.3) 0 1px, transparent 2px); background-size: 143px 117px, 211px 173px, 179px 149px; opacity: 0.7; animation: firefly-drift 12s ease-in-out infinite alternate; }
	.visual-stage::after { z-index: 0; background: radial-gradient(ellipse at 50% 120%, rgba(91,220,159,0.18), transparent 58%); mix-blend-mode: screen; }
	.visual-stage :global(canvas) { position: relative; z-index: 1; display: block; width: 100%; height: 100%; opacity: 0.9; }
	.visual-hud { position: absolute; z-index: 1; inset: 12px 14px auto; display: flex; justify-content: space-between; pointer-events: none; color: rgba(255,255,255,0.54); font: 700 0.56rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.08em; }
	.visual-hud b { color: var(--accent); }
	.visual-mode { position: absolute; z-index: 1; right: 14px; bottom: 12px; color: rgba(255,255,255,0.44); font: 700 0.54rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.08em; }
	.visual-error { margin: 8px 2px 0; color: #ff9a8f; font: 700 0.58rem/1.2 'SFMono-Regular', Consolas, monospace; }
	@keyframes firefly-drift { from { transform: translate3d(-4px, 3px, 0) scale(1); } to { transform: translate3d(5px, -4px, 0) scale(1.08); } }
	@media (prefers-reduced-motion: reduce) { .visual-stage::before { animation: none; } }
	@media (max-width: 700px) {
		.visual-panel { padding: 8px; border-radius: 13px; }
		.visual-header { margin-bottom: 6px; }
		.visual-kicker { margin-bottom: 3px; font-size: 0.5rem; }
		.visual-header strong { font-size: 0.62rem; }
		.visual-actions { gap: 4px; }
		.visual-actions button { min-height: 28px; padding: 5px 7px; font-size: 0.48rem; }
		.visual-stage { min-height: 112px; border-radius: 9px; }
		.visual-hud { inset: 8px 9px auto; font-size: 0.46rem; }
		.visual-mode { right: 9px; bottom: 8px; font-size: 0.44rem; }
	}
</style>
