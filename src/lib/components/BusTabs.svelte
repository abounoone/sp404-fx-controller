<!-- src/lib/components/BusTabs.svelte -->
<script lang="ts">
	import { CHANNELS } from '#lib/effects-data.ts';

	let {
		activeChannel,
		mode,
		onselectchannel,
		ontogglemode,
		onopensettings
	}: {
		activeChannel: number;
		mode: 'jam' | 'mixer';
		onselectchannel: (channel: number) => void;
		ontogglemode: () => void;
		onopensettings: () => void;
	} = $props();
</script>

<header class="bus-tabs">
	<nav>
		{#each CHANNELS as ch (ch.channel)}
			<button
				class:active={ch.channel === activeChannel}
				aria-current={ch.channel === activeChannel ? 'page' : undefined}
				onclick={() => onselectchannel(ch.channel)}
			>
				{ch.label}
			</button>
		{/each}
	</nav>
	<div class="actions">
		<button class="mode-toggle" onclick={ontogglemode}>
			{mode === 'jam' ? 'Effect Jam' : 'Mixer'}
		</button>
		<button class="settings" onclick={onopensettings} aria-label="Settings">⚙</button>
	</div>
</header>

<style>
	.bus-tabs {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 8px 12px;
		background: #111;
		color: #eee;
		position: sticky;
		top: 0;
		z-index: 10;
	}
	nav {
		display: flex;
		gap: 8px;
		overflow-x: auto;
	}
	nav button {
		background: none;
		border: none;
		color: #aaa;
		font-size: 1rem;
		padding: 6px 10px;
		border-radius: 8px;
		white-space: nowrap;
	}
	nav button.active {
		background: #333;
		color: #fff;
	}
	.actions {
		display: flex;
		gap: 8px;
		align-items: center;
	}
	.mode-toggle {
		background: #333;
		color: #fff;
		border: none;
		border-radius: 16px;
		padding: 6px 14px;
	}
	.settings {
		background: none;
		border: none;
		color: #ccc;
		font-size: 1.2rem;
	}
</style>
