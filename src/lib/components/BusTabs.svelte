<!-- src/lib/components/BusTabs.svelte -->
<script lang="ts">
	import { CHANNELS } from '#lib/effects-data.ts';

	let {
		activeChannel,
		mode,
		connectionStatus,
		onselectchannel,
		ontogglemode,
		onopensettings
	}: {
		activeChannel: number;
		mode: 'jam' | 'mixer';
		connectionStatus: 'unsupported' | 'disconnected' | 'connected' | 'no-access';
		onselectchannel: (channel: number) => void;
		ontogglemode: () => void;
		onopensettings: () => void;
	} = $props();
</script>

<header class="bus-tabs">
	<nav aria-label="Effect bus">
		{#each CHANNELS as ch (ch.channel)}
			<button
				type="button"
				class:active={ch.channel === activeChannel}
				class:bus12={ch.group === 'bus12'}
				class:bus34={ch.group === 'bus34'}
				class:input={ch.group === 'input'}
				aria-pressed={ch.channel === activeChannel}
				onclick={() => onselectchannel(ch.channel)}
			>
				<span class="tab-led" aria-hidden="true"></span>
				{ch.label}
			</button>
		{/each}
	</nav>
	<div class="actions">
		{#if connectionStatus !== 'connected'}
			<span class="midi-warning" role="status"><span class="warning-dot"></span>MIDI: {connectionStatus}</span>
		{/if}
		<button class="mode-toggle" type="button" onclick={ontogglemode}>
			{mode === 'jam' ? 'Effect Jam' : 'Mixer'}
		</button>
		<button class="settings" type="button" onclick={onopensettings} aria-label="Settings">⚙</button>
	</div>
</header>

<style>
	.bus-tabs {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 16px;
		padding: 16px 22px 12px;
		background: rgba(246, 239, 227, 0.94);
		border-bottom: 2px solid #241f1a;
		position: sticky;
		top: 0;
		z-index: 10;
		backdrop-filter: blur(18px) saturate(1.1);
	}
	nav {
		display: flex;
		gap: 6px;
		overflow-x: auto;
		min-width: 0;
		flex: 1;
		scrollbar-width: none;
	}
	nav::-webkit-scrollbar { display: none; }
	nav button {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		background: transparent;
		border: 2px solid transparent;
		color: #6b5d51;
		font: 700 0.78rem/1 'SFMono-Regular', Consolas, monospace;
		letter-spacing: 0.06em;
		padding: 9px 12px;
		border-radius: 8px 18px 7px 14px;
		white-space: nowrap;
		transition: color 160ms ease, background 160ms ease, border-color 160ms ease;
	}
	nav button:hover { color: #241f1a; }
	nav button.active {
		color: #241f1a;
		background: #f3c342;
		border-color: #241f1a;
		transform: translateY(-1px);
	}
	nav button.active.bus12 { box-shadow: 3px 4px 0 #241f1a; }
	nav button.active.bus34 { background: #79b94b; box-shadow: 3px 4px 0 #241f1a; }
	nav button.active.input { background: #58b9c9; box-shadow: 3px 4px 0 #241f1a; }
	.tab-led {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: #b6a797;
		box-shadow: 0 0 0 3px rgba(36,31,26,0.06);
	}
	.active.bus12 .tab-led { background: #f04f2f; box-shadow: 0 0 12px rgba(240, 79, 47, 0.7); }
	.active.bus34 .tab-led { background: #2f7d32; box-shadow: 0 0 12px rgba(47, 125, 50, 0.55); }
	.active.input .tab-led { background: #147d92; box-shadow: 0 0 12px rgba(20, 125, 146, 0.55); }
	.actions {
		display: flex;
		gap: 10px;
		align-items: center;
		flex: 0 0 auto;
	}
	.midi-warning {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		font: 700 0.65rem/1 'SFMono-Regular', Consolas, monospace;
		letter-spacing: 0.04em;
		color: #a63120;
		background: #f8d7c7;
		border: 2px solid #a63120;
		padding: 8px 10px;
		border-radius: 12px;
		white-space: nowrap;
	}
	.warning-dot { width: 6px; height: 6px; border-radius: 50%; background: #f04f2f; }
	.mode-toggle {
		background: #241f1a;
		color: #fffaf0;
		border: 2px solid #241f1a;
		border-radius: 7px 16px 6px 13px;
		padding: 9px 14px;
		font: 800 0.72rem/1 'SFMono-Regular', Consolas, monospace;
		letter-spacing: 0.03em;
		box-shadow: 3px 4px 0 rgba(36,31,26,0.2);
	}
	.mode-toggle:hover { background: #4a3e34; }
	.settings {
		background: none;
		border: none;
		color: #241f1a;
		font-size: 1.35rem;
		line-height: 1;
		padding: 4px;
	}
	.actions button:focus-visible, nav button:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 3px;
	}
	@media (max-width: 680px) {
		.bus-tabs { padding: 8px 8px 7px; gap: 8px; align-items: center; }
		.bus-tabs nav { gap: 2px; }
		nav button { gap: 5px; padding: 8px 7px; font-size: 0.62rem; }
		.actions { gap: 4px; }
		.midi-warning { display: none; }
		.mode-toggle { padding: 8px 9px; font-size: 0.58rem; }
		.settings { padding: 3px; font-size: 1.15rem; }
	}
	@media (max-width: 900px) and (orientation: landscape) {
		.bus-tabs { padding: 5px 7px 4px; gap: 6px; }
		nav { gap: 2px; }
		nav button { gap: 5px; padding: 6px 8px; font-size: 0.62rem; }
		.midi-warning { display: none; }
		.actions { gap: 4px; }
		.mode-toggle { padding: 7px 9px; font-size: 0.58rem; }
		.settings { padding: 3px; font-size: 1.15rem; }
	}
</style>
