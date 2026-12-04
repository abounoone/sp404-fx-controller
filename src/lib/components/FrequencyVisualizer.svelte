<script lang="ts">
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import type { CtrlValues } from '#lib/stores/busState.svelte.ts';
	import { readFrequencyBands, type FrequencyBands } from '#lib/frequency-bands.ts';

	let { values }: { values: CtrlValues } = $props();

	type Palette = { name: string; core: string; hot: string; cool: string; background: string };

	const palettes: Palette[] = [
		{ name: 'VERMILION STUDY', core: '#ef5a3c', hot: '#f3c342', cool: '#2f78c4', background: '#f4e8d5' },
		{ name: 'ACID GARDEN', core: '#79b94b', hot: '#f04f2f', cool: '#147d92', background: '#e6eed6' },
		{ name: 'ULTRAMARINE WASH', core: '#2f78c4', hot: '#ef5a3c', cool: '#43358b', background: '#dfe9f0' },
		{ name: 'ORANGE NOISE', core: '#e68a32', hot: '#241f1a', cool: '#a63120', background: '#f2ddc7' }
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
		if (event.pointerType !== 'touch' && event.pointerType !== 'pen' && event.pointerType !== 'mouse') return;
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
		scene.add(new THREE.HemisphereLight('#fff8ef', '#4b4054', 1.25));
		const keyLight = new THREE.PointLight(palette.core, 2.8, 9, 2);
		keyLight.position.set(2.2, 2.5, 3.8);
		scene.add(keyLight);
		const rimLight = new THREE.PointLight(palette.hot, 1.7, 8, 2);
		rimLight.position.set(-2.4, -1.2, 2.6);
		scene.add(rimLight);

		const stage = new THREE.Group();
		stage.rotation.x = -0.22;
		scene.add(stage);

		const coreMaterial = new THREE.MeshPhysicalMaterial({ color: palette.core, emissive: palette.core, emissiveIntensity: 0.42, roughness: 0.24, metalness: 0.12, clearcoat: 0.92, clearcoatRoughness: 0.12, iridescence: 0.28, flatShading: true, transparent: true, opacity: 0.94 });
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

		const smokeCount = 180;
		const smokePositions = new Float32Array(smokeCount * 3);
		const smokeBase = new Float32Array(smokeCount * 3);
		const smokePhase = new Float32Array(smokeCount);
		const smokeDrift = new Float32Array(smokeCount);
		for (let index = 0; index < smokeCount; index += 1) {
			const angle = index * 2.618;
			const radius = 0.78 + (index % 11) * 0.105;
			const offset = index * 3;
			smokeBase[offset] = Math.cos(angle) * radius;
			smokeBase[offset + 1] = -1.25 + (index % 23) * 0.11;
			smokeBase[offset + 2] = Math.sin(angle) * radius * 0.7;
			smokePhase[index] = (index * 0.91) % (Math.PI * 2);
			smokeDrift[index] = 0.05 + (index % 7) * 0.018;
			smokePositions[offset] = smokeBase[offset];
			smokePositions[offset + 1] = smokeBase[offset + 1];
			smokePositions[offset + 2] = smokeBase[offset + 2];
		}
		const smokeGeometry = new THREE.BufferGeometry();
		smokeGeometry.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));
		const smokeMaterial = new THREE.PointsMaterial({ color: palette.hot, size: 0.055, sizeAttenuation: true, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false });
		const smoke = new THREE.Points(smokeGeometry, smokeMaterial);
		stage.add(smoke);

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
			keyLight.color.set(palette.core);
			keyLight.intensity = 2.2 + high * 3.6;
			keyLight.position.x = Math.sin(time * 0.00028) * 2.4;
			keyLight.position.y = 2.1 + Math.cos(time * 0.00019) * 0.8;
			rimLight.color.set(palette.hot);
			rimLight.intensity = 1.2 + mid * 2.2;
			rimLight.position.x = Math.cos(time * 0.00021) * 2.6;
			rimLight.position.y = -1.2 + Math.sin(time * 0.00017) * 0.7;
			bloomMaterial.color.set(palette.core);
			ringMaterial.color.set(palette.hot);
			rootMaterial.color.set(palette.cool);
			particleMaterial.color.set(palette.cool);
			smokeMaterial.color.set(palette.hot);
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
			for (let index = 0; index < smokeCount; index += 1) {
				const offset = index * 3;
				const phase = smokePhase[index];
				const drift = smokeDrift[index] * (1 + low * 0.75);
				smokePositions[offset] = smokeBase[offset] + Math.sin(time * 0.0002 + phase) * drift;
				smokePositions[offset + 1] = smokeBase[offset + 1] + Math.sin(time * 0.00016 + phase) * drift * 2.4 + low * 0.16;
				smokePositions[offset + 2] = smokeBase[offset + 2] + Math.cos(time * 0.00018 + phase) * drift;
			}
			smokeGeometry.attributes.position.needsUpdate = true;
			smokeMaterial.size = 0.042 + mid * 0.065;
			smokeMaterial.opacity = 0.28 + high * 0.24;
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
			smokeGeometry.dispose();
			smokeMaterial.dispose();
			renderer.dispose();
			audioStream?.getTracks().forEach((track) => track.stop());
		};
	});
</script>

<section class="visual-panel" aria-label="Frequency reactive 3D visualizer">
	<div class="visual-header">
		<div>
			<p class="visual-kicker">PIXEL SMOKE · RAYTRACE LIGHT</p>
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
	.visual-panel { padding: 14px; border: 1px solid rgba(74,65,59,0.14); border-radius: 24px; background: rgba(255,255,255,0.54); box-shadow: 0 16px 38px rgba(62,49,42,0.1); }
	.visual-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 2px 10px; }
	.visual-kicker { margin: 0 0 5px; color: #8a817a; font: 700 0.6rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.08em; }
	.visual-header strong { color: #514741; font: 800 0.76rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.06em; }
	.visual-actions { display: flex; gap: 6px; }
	.visual-actions button { min-height: 34px; padding: 7px 10px; border: 1px solid rgba(74,65,59,0.14); border-radius: 999px; background: rgba(255,255,255,0.68); color: #756a63; font: 800 0.58rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.06em; touch-action: manipulation; box-shadow: 0 6px 16px rgba(62,49,42,0.08); }
	.visual-actions button.linked, .visual-actions button:active { color: #fffaf7; border-color: transparent; background: var(--visual-accent); }
	.visual-stage { position: relative; min-height: 250px; overflow: hidden; border: 1px solid rgba(74,65,59,0.14); border-radius: 22px; background: radial-gradient(circle at 50% 46%, var(--visual-accent), transparent 13%), radial-gradient(ellipse at 20% 100%, rgba(239, 90, 60, 0.22), transparent 42%), radial-gradient(ellipse at 85% 0%, rgba(47, 120, 196, 0.14), transparent 36%), var(--visual-bg); }
	.visual-stage::before, .visual-stage::after { position: absolute; inset: 0; content: ''; pointer-events: none; }
	.visual-stage::before { z-index: 0; background: radial-gradient(circle at 18% 22%, rgba(255,255,255,0.56) 0 1px, transparent 2px), radial-gradient(circle at 76% 34%, rgba(255,255,255,0.42) 0 1px, transparent 2px), radial-gradient(circle at 63% 78%, rgba(255,255,255,0.48) 0 1px, transparent 2px); background-size: 143px 117px, 211px 173px, 179px 149px; opacity: 0.7; animation: firefly-drift 12s ease-in-out infinite alternate; }
	.visual-stage::after { z-index: 0; background: radial-gradient(ellipse at 50% 120%, rgba(239,90,60,0.22), transparent 58%); mix-blend-mode: multiply; }
	.visual-stage :global(canvas) { position: relative; z-index: 1; display: block; width: 100%; height: 100%; opacity: 0.9; }
	.visual-hud { position: absolute; z-index: 1; inset: 12px 14px auto; display: flex; justify-content: space-between; pointer-events: none; color: rgba(81,71,65,0.66); font: 700 0.56rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.08em; }
	.visual-hud b { color: #514741; }
	.visual-mode { position: absolute; z-index: 1; right: 14px; bottom: 12px; color: rgba(81,71,65,0.56); font: 700 0.54rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.08em; }
	.visual-error { margin: 8px 2px 0; color: #a64739; font: 700 0.58rem/1.2 'SFMono-Regular', Consolas, monospace; }
	@keyframes firefly-drift { from { transform: translate3d(-4px, 3px, 0) scale(1); } to { transform: translate3d(5px, -4px, 0) scale(1.08); } }
	@media (prefers-reduced-motion: reduce) { .visual-stage::before { animation: none; } }
	@media (max-width: 700px) {
		.visual-panel { padding: 8px; border-radius: 18px; }
		.visual-header { margin-bottom: 6px; }
		.visual-kicker { margin-bottom: 3px; font-size: 0.5rem; }
		.visual-header strong { font-size: 0.62rem; }
		.visual-actions { gap: 4px; }
		.visual-actions button { min-height: 28px; padding: 5px 7px; font-size: 0.48rem; }
		.visual-stage { min-height: 112px; border-radius: 16px; }
		.visual-hud { inset: 8px 9px auto; font-size: 0.46rem; }
		.visual-mode { right: 9px; bottom: 8px; font-size: 0.44rem; }
	}
</style>
