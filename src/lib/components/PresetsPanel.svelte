<!-- src/lib/components/PresetsPanel.svelte -->
<script lang="ts">
	import type { Preset } from '#lib/presets.ts';

	let {
		presets,
		oncreate,
		onrecall,
		ondelete,
		onclose
	}: {
		presets: Preset[];
		oncreate: (name: string) => void;
		onrecall: (id: string) => void;
		ondelete: (id: string) => void;
		onclose: () => void;
	} = $props();

	let newName = $state('');

	function handleCreate() {
		const name = newName.trim();
		if (!name) return;
		oncreate(name);
		newName = '';
	}
</script>

<div class="presets-panel">
	<header>
		<h2>Presets</h2>
		<button onclick={onclose}>Close</button>
	</header>

	<form class="new-preset" onsubmit={(e) => { e.preventDefault(); handleCreate(); }}>
		<input placeholder="Preset name" bind:value={newName} />
		<button type="submit">Save current</button>
	</form>

	{#if presets.length === 0}
		<p class="empty-state">No presets yet.</p>
	{:else}
		<ul>
			{#each presets as preset (preset.id)}
				<li>
					<span>{preset.name}</span>
					<div class="row-actions">
						<button onclick={() => onrecall(preset.id)}>Recall</button>
						<button onclick={() => ondelete(preset.id)}>Delete</button>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.presets-panel {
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
	.new-preset {
		display: flex;
		gap: 8px;
		margin: 12px 0;
	}
	.new-preset input {
		flex: 1;
		padding: 8px;
		background: #1a1a1a;
		border: 1px solid #333;
		color: #eee;
		border-radius: 6px;
	}
	.empty-state {
		color: #888;
		font-size: 0.9rem;
	}
	ul {
		list-style: none;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		background: #1a1a1a;
		border: 1px solid #333;
		border-radius: 6px;
		padding: 8px 12px;
	}
	.row-actions {
		display: flex;
		gap: 8px;
	}
</style>
