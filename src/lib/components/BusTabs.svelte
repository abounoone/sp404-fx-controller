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
		background: rgba(250, 249, 247, 0.82);
		border-bottom: 1px solid rgba(74,65,59,0.12);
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
		border: 1px solid transparent;
		color: #7e756e;
		font: 700 0.78rem/1 'SFMono-Regular', Consolas, monospace;
		letter-spacing: 0.06em;
		padding: 9px 12px;
		border-radius: 999px;
		white-space: nowrap;
		transition: color 160ms ease, background 160ms ease, border-color 160ms ease;
	}
	nav button:hover { color: #332d29; }
	nav button.active {
		color: #332d29;
		background: rgba(243, 195, 66, 0.24);
		border-color: rgba(243, 195, 66, 0.46);
		transform: translateY(-1px);
	}
	nav button.active.bus12 { box-shadow: inset 0 -2px #ef6c59; }
	nav button.active.bus34 { background: rgba(121,185,75,0.18); box-shadow: inset 0 -2px #79b94b; }
	nav button.active.input { background: rgba(88,185,201,0.18); box-shadow: inset 0 -2px #58b9c9; }
	.tab-led {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: #c5bdb6;
		box-shadow: 0 0 0 3px rgba(74,65,59,0.06);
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
		color: #a64739;
		background: rgba(239,108,89,0.12);
		border: 1px solid rgba(166,71,57,0.24);
		padding: 8px 10px;
		border-radius: 12px;
		white-space: nowrap;
	}
	.warning-dot { width: 6px; height: 6px; border-radius: 50%; background: #f04f2f; }
	.mode-toggle {
		background: #332d29;
		color: #fffaf7;
		border: 1px solid rgba(51,45,41,0.24);
		border-radius: 999px;
		padding: 9px 14px;
		font: 800 0.72rem/1 'SFMono-Regular', Consolas, monospace;
		letter-spacing: 0.03em;
		box-shadow: 0 7px 18px rgba(62,49,42,0.16);
	}
	.mode-toggle:hover { background: #4a3e34; }
	.settings {
		background: none;
		border: none;
		color: #514741;
		font-size: 1.35rem;
		line-height: 1;
		padding: 4px;
	}
	.actions button:focus-visible, nav button:focus-visible {
		outline: 2px solid #ef6c59;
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
