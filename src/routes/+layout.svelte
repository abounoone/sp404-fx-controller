<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import { pwaInfo } from 'virtual:pwa-info';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<!-- @vite-pwa/sveltekit disables the normal index.html transform, so the manifest link and
	     service worker registration script it would otherwise inject must be rendered here. -->
	{#if pwaInfo}
		{@html pwaInfo.webManifest.linkTag}
		{@html pwaInfo.registerSW?.scriptTag ?? ''}
	{/if}
</svelte:head>

{@render children()}
