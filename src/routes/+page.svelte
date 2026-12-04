<!-- src/routes/+page.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import BusTabs from '#lib/components/BusTabs.svelte';
	import EffectJamView from '#lib/components/EffectJamView.svelte';
	import MobileControlWall from '#lib/components/MobileControlWall.svelte';
	import MixerView from '#lib/components/MixerView.svelte';
	import OnboardingPanel from '#lib/components/OnboardingPanel.svelte';
	import PresetsPanel from '#lib/components/PresetsPanel.svelte';
	import SettingsView from '#lib/components/SettingsView.svelte';
	import { createBusStateStore } from '#lib/stores/busState.svelte.ts';
	import { CTRL_CC_BY_INDEX, MIDI_CC, MidiConnection, buildControlChangeMessage, efxSwitchValue } from '#lib/midi.ts';
	import { effectsForChannel } from '#lib/effects-data.ts';
	import {
		loadOverrides,
		saveOverrides,
		setLabelOverride,
		labelsFor,
		type LabelOverrides
	} from '#lib/param-labels.ts';
	import { deletePreset, listPresets, loadPresetChannels, savePreset, type Preset } from '#lib/presets.ts';

	const busState = createBusStateStore();
	const midi = new MidiConnection();

	let activeChannel = $state(1);
	let mode = $state<'jam' | 'mixer'>('jam');
	let showPresets = $state(false);
	let showSettings = $state(false);
	let showOnboarding = $state(false);
	let overrides = $state<LabelOverrides>({});
	let presets = $state<Preset[]>([]);
	let presetError = $state<string | null>(null);
	let outputs = $state(midi.listOutputs());
	let connection = $state(midi.state);
	const wallTouchCount = new Map<number, number>();
	const wallTouchOwnsEfx = new Set<number>();

	onMount(async () => {
		showOnboarding = localStorage.getItem('sp404-onboarding-seen') !== '1';
		overrides = loadOverrides();
		presets = await listPresets();
		await midi.connect();
		connection = midi.state;
		outputs = midi.listOutputs();
	});

	function closeOnboarding() {
		localStorage.setItem('sp404-onboarding-seen', '1');
		showOnboarding = false;
	}

	function currentEffectName(channel: number) {
		const effects = effectsForChannel(channel);
		return effects[busState.get(channel).effectIndex] ?? 'Off';
	}

	function handleCtrlChange(ctrlIndex: number, value: number) {
		const effectIndex = busState.get(activeChannel).effectIndex;
		busState.updateCtrl(activeChannel, effectIndex, ctrlIndex, value);
		midi.send(buildControlChangeMessage(activeChannel, CTRL_CC_BY_INDEX[ctrlIndex], value));
	}

	function handlePadCtrlChange(effectIndex: number, ctrlIndex: number, value: number) {
		busState.updateCtrl(activeChannel, effectIndex, ctrlIndex, value);
		if (busState.get(activeChannel).effectIndex === effectIndex) {
			midi.send(buildControlChangeMessage(activeChannel, CTRL_CC_BY_INDEX[ctrlIndex], value));
		}
	}

	function handleSelectEffect(index: number) {
		handleSelectEffectForChannel(activeChannel, index);
	}

	function handleSelectEffectForChannel(channel: number, index: number) {
		busState.updateEffect(channel, index);
		midi.send(buildControlChangeMessage(channel, MIDI_CC.EFX_NUMBER, index));
	}

	function handleWallSelectEffect(channel: number, index: number) {
		activeChannel = channel;
		handleSelectEffectForChannel(channel, index);
	}

	function handleToggleEfx() {
		handleToggleEfxForChannel(activeChannel);
	}

	function handleToggleEfxForChannel(channel: number) {
		const next = !busState.get(channel).efxOn;
		busState.updateEfxOn(channel, next);
		midi.send(buildControlChangeMessage(channel, MIDI_CC.EFX_SWITCH, efxSwitchValue(next)));
	}

	function handleWallToggleEfx(channel: number) {
		activeChannel = channel;
		handleToggleEfxForChannel(channel);
	}

	function handleWallPadStart(channel: number, effectIndex: number) {
		activeChannel = channel;
		handleSelectEffectForChannel(channel, effectIndex);
		const previousTouches = wallTouchCount.get(channel) ?? 0;
		wallTouchCount.set(channel, previousTouches + 1);
		if (previousTouches === 0 && !busState.get(channel).efxOn) {
			wallTouchOwnsEfx.add(channel);
			busState.updateEfxOn(channel, true);
			midi.send(buildControlChangeMessage(channel, MIDI_CC.EFX_SWITCH, efxSwitchValue(true)));
		}
	}

	function handleWallPadEnd(channel: number, _effectIndex: number) {
		const nextTouches = Math.max(0, (wallTouchCount.get(channel) ?? 1) - 1);
		if (nextTouches > 0) {
			wallTouchCount.set(channel, nextTouches);
			return;
		}
		wallTouchCount.delete(channel);
		if (!wallTouchOwnsEfx.delete(channel) || !busState.get(channel).efxOn) return;
		busState.updateEfxOn(channel, false);
		midi.send(buildControlChangeMessage(channel, MIDI_CC.EFX_SWITCH, efxSwitchValue(false)));
	}

	function handleWallPadCtrlChange(channel: number, effectIndex: number, ctrlIndex: number, value: number) {
		busState.updateCtrl(channel, effectIndex, ctrlIndex, value);
		if (busState.get(channel).effectIndex === effectIndex) {
			midi.send(buildControlChangeMessage(channel, CTRL_CC_BY_INDEX[ctrlIndex], value));
		}
	}

	function handleSaveLabels(labels: string[]) {
		overrides = setLabelOverride(overrides, String(activeChannel), currentEffectName(activeChannel), labels);
		saveOverrides(overrides);
	}

	async function handleCreatePreset(name: string) {
		try {
			await savePreset(name, busState.getAll());
			presets = await listPresets();
			presetError = null;
		} catch (err) {
			presetError = `Failed to save preset: ${err instanceof Error ? err.message : String(err)}`;
		}
	}

	async function handleRecallPreset(id: string) {
		try {
			const channels = await loadPresetChannels(id);
			if (channels) busState.setAll(channels);
			presetError = null;
		} catch (err) {
			presetError = `Failed to recall preset: ${err instanceof Error ? err.message : String(err)}`;
		}
	}

	async function handleDeletePreset(id: string) {
		try {
			await deletePreset(id);
			presets = await listPresets();
			presetError = null;
		} catch (err) {
			presetError = `Failed to delete preset: ${err instanceof Error ? err.message : String(err)}`;
		}
	}

	async function handleRetryMidi() {
		await midi.connect();
		connection = midi.state;
		outputs = midi.listOutputs();
	}
</script>

<BusTabs
	{activeChannel}
	{mode}
	connectionStatus={connection.status}
	onselectchannel={(ch) => (activeChannel = ch)}
	ontogglemode={() => (mode = mode === 'jam' ? 'mixer' : 'jam')}
	onopensettings={() => (showSettings = true)}
/>

<main class="app-surface" class:mobile-wall-active={mode === 'jam'}>
	{#if mode === 'jam'}
		<EffectJamView
			channel={activeChannel}
			state={busState.get(activeChannel)}
			labelOverrides={overrides}
			onselecteffect={handleSelectEffect}
			ontoggleefx={handleToggleEfx}
			onpadctrlchange={handlePadCtrlChange}
		/>
	{:else}
		<MixerView
			channel={activeChannel}
			state={busState.get(activeChannel)}
			labelOverrides={overrides}
			onselecteffect={handleSelectEffect}
			onctrlchange={handleCtrlChange}
		/>
	{/if}
</main>

{#if mode === 'jam'}
	<MobileControlWall
		{activeChannel}
		states={busState.getAll()}
		labelOverrides={overrides}
		onselecteffect={handleWallSelectEffect}
		ontoggleefx={handleWallToggleEfx}
		onpadctrlchange={handleWallPadCtrlChange}
		onpadstart={handleWallPadStart}
		onpadend={handleWallPadEnd}
	/>
{/if}

{#if presetError}
	<p class="preset-error" role="alert">{presetError}</p>
{/if}

<button class="presets-fab" onclick={() => (showPresets = true)}>Presets</button>
<button class="guide-fab" onclick={() => (showOnboarding = true)}>Guide</button>

{#if showPresets}
	<PresetsPanel
		{presets}
		oncreate={handleCreatePreset}
		onrecall={handleRecallPreset}
		ondelete={handleDeletePreset}
		onclose={() => (showPresets = false)}
	/>
{/if}

{#if showSettings}
	<SettingsView
		{connection}
		{outputs}
		selectedOutputId={midi.selectedOutputId}
		currentChannel={activeChannel}
		currentEffectName={currentEffectName(activeChannel)}
		currentLabels={labelsFor(String(activeChannel), currentEffectName(activeChannel), overrides)}
		onselectoutput={(id) => midi.selectOutput(id)}
		onretry={handleRetryMidi}
		onsavelabels={handleSaveLabels}
		onclose={() => (showSettings = false)}
	/>
{/if}

{#if showOnboarding}
	<OnboardingPanel onclose={closeOnboarding} />
{/if}

<style>
	:global(body) {
		margin: 0;
		min-width: 320px;
		background: #f2f0ec;
		color: #292521;
		font-family:
			system-ui,
			-apple-system,
			sans-serif;
	}
	:global(button), :global(input) { font: inherit; }
	:global(::selection) { background: #ef6c59; color: #fffaf7; }
	.app-surface {
		background:
			radial-gradient(circle at 8% 0%, rgba(239, 108, 89, 0.12), transparent 28%),
			radial-gradient(circle at 94% 14%, rgba(72, 133, 220, 0.1), transparent 30%),
			linear-gradient(180deg, #f8f6f3 0%, #efede9 100%);
		min-height: 100dvh;
	}
	@media (max-width: 900px) and (orientation: landscape) {
		:global(body) { overflow-x: hidden; }
		.app-surface.mobile-wall-active { display: none; }
	}
	.preset-error {
		position: fixed;
		bottom: 64px;
		right: 16px;
		max-width: 240px;
		margin: 0;
		padding: 8px 12px;
		background: #332d29;
		color: #ffc1b5;
		border-radius: 8px;
		font-size: 0.8rem;
		z-index: 15;
	}
	.presets-fab {
		position: fixed;
		bottom: 16px;
		right: 16px;
		background: rgba(51, 45, 41, 0.94);
		color: #fffaf7;
		border: 1px solid rgba(51, 45, 41, 0.24);
		border-radius: 999px;
		padding: 10px 20px;
		z-index: 15;
	}
	.guide-fab {
		position: fixed;
		bottom: 16px;
		left: 16px;
		background: rgba(255,255,255,0.82);
		color: #4a413b;
		border: 1px solid rgba(74,65,59,0.16);
		border-radius: 999px;
		padding: 10px 18px;
		z-index: 15;
	}
</style>
