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
		padding: 18px 22px 14px;
		background: linear-gradient(180deg, rgba(4, 25, 19, 0.96), rgba(4, 25, 19, 0.72));
		border-bottom: 1px solid rgba(167, 243, 193, 0.1);
		position: sticky;
		top: 0;
		z-index: 10;
		backdrop-filter: blur(20px) saturate(1.25);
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
		color: #9c8a83;
		font: 700 0.78rem/1 'SFMono-Regular', Consolas, monospace;
		letter-spacing: 0.06em;
		padding: 9px 12px;
		border-radius: 999px 999px 12px 12px;
		white-space: nowrap;
		transition: color 160ms ease, background 160ms ease, border-color 160ms ease;
	}
	nav button:hover { color: #f6e8df; }
	nav button.active {
		color: #ecfff0;
		background: rgba(137, 230, 168, 0.1);
		border-color: rgba(167, 243, 193, 0.2);
		transform: translateY(-1px);
	}
	nav button.active.bus12 { box-shadow: inset 0 -2px #e8c66a; }
	nav button.active.bus34 { box-shadow: inset 0 -2px #8de6a8; }
	nav button.active.input { box-shadow: inset 0 -2px #72d9d0; }
	.tab-led {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: #5e4d48;
		box-shadow: 0 0 0 3px rgba(255,255,255,0.03);
	}
	.active.bus12 .tab-led { background: #e8c66a; box-shadow: 0 0 12px rgba(232, 198, 106, 0.7); }
	.active.bus34 .tab-led { background: #8de6a8; box-shadow: 0 0 12px rgba(141, 230, 168, 0.7); }
	.active.input .tab-led { background: #72d9d0; box-shadow: 0 0 12px rgba(114, 217, 208, 0.7); }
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
		color: #ff8a80;
		background: rgba(105, 28, 24, 0.55);
		border: 1px solid rgba(255, 113, 100, 0.25);
		padding: 8px 10px;
		border-radius: 12px;
		white-space: nowrap;
	}
	.warning-dot { width: 6px; height: 6px; border-radius: 50%; background: #ff7164; }
	.mode-toggle {
		background: linear-gradient(135deg, #315c4d, #214337);
		color: #fff8f4;
		border: 1px solid rgba(255,255,255,0.15);
		border-radius: 18px;
		padding: 9px 14px;
		font: 800 0.72rem/1 'SFMono-Regular', Consolas, monospace;
		letter-spacing: 0.03em;
		box-shadow: inset 0 1px rgba(255,255,255,0.2);
	}
	.mode-toggle:hover { background: #3e735e; }
	.settings {
		background: none;
		border: none;
		color: #f1e4dc;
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
