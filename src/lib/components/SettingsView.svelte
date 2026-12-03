<!-- src/lib/components/SettingsView.svelte -->
<script lang="ts">
	import type { MidiConnectionState, MidiOutputInfo } from '#lib/midi.ts';

	let {
		connection,
		outputs,
		selectedOutputId,
		currentChannel,
		currentEffectName,
		currentLabels,
		onselectoutput,
		onretry,
		onsavelabels,
		onclose
	}: {
		connection: MidiConnectionState;
		outputs: MidiOutputInfo[];
		selectedOutputId: string | null;
		currentChannel: number;
		currentEffectName: string;
		currentLabels: string[];
		onselectoutput: (id: string) => void;
		onretry: () => void;
		onsavelabels: (labels: string[]) => void;
		onclose: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let editableLabels = $state<string[]>([...currentLabels]);

	function updateLabel(index: number, value: string) {
		editableLabels = editableLabels.map((l, i) => (i === index ? value : l));
	}

	function handleSaveLabels() {
		const sanitized = editableLabels.map((label, i) => {
			const trimmed = label.trim();
			return trimmed.length > 0 ? trimmed : `Ctrl ${i + 1}`;
		});
		onsavelabels(sanitized);
	}
</script>

<div class="settings-view">
	<header>
		<h2>Settings</h2>
		<button onclick={onclose}>Close</button>
	</header>

	<section>
		<p class="status" class:ok={connection.status === 'connected'}>
			MIDI: {connection.status}
			{#if connection.error}
				— {connection.error}
			{/if}
		</p>
		<button onclick={onretry}>Retry MIDI access</button>
	</section>

	<section>
		<h3>Output device</h3>
		{#if outputs.length === 0}
			<p>No MIDI outputs found. Connect the SP-404 MKII via USB and press Retry.</p>
		{:else}
			<ul>
				{#each outputs as output (output.id)}
					<li>
						<label>
							<input
								type="radio"
								name="midi-output"
								checked={output.id === selectedOutputId}
								onchange={() => onselectoutput(output.id)}
							/>
							{output.name}
						</label>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section>
		<h3>Rename Ctrl labels — {currentEffectName} (channel {currentChannel})</h3>
		<p class="hint">
			Turn the matching physical knob on the SP-404 MKII and read the real parameter name off its
			screen, then type it here.
		</p>
		<div class="label-editor">
			{#each editableLabels as label, i (i)}
				<input
					value={label}
					aria-label={`Ctrl ${i + 1} label`}
					oninput={(e) => updateLabel(i, (e.target as HTMLInputElement).value)}
				/>
			{/each}
		</div>
		<button onclick={handleSaveLabels}>Save labels</button>
	</section>
</div>

<style>
	.settings-view {
		position: fixed;
		inset: 0;
		background: #0c0c0c;
		color: #eee;
		padding: 16px;
		overflow-y: auto;
		z-index: 20;
	}
	header {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.status {
		padding: 8px 12px;
		border-radius: 6px;
		background: #3a1a1a;
		color: #ff8a80;
	}
	.status.ok {
		background: #1a3a1a;
		color: #7cfc00;
	}
	ul {
		list-style: none;
		padding: 0;
	}
	li {
		padding: 6px 0;
	}
	.hint {
		font-size: 0.8rem;
		color: #999;
	}
	.label-editor {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 8px;
		margin: 8px 0;
	}
	.label-editor input {
		padding: 6px;
		background: #1a1a1a;
		border: 1px solid #333;
		color: #eee;
		border-radius: 6px;
	}
</style>
