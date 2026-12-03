import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-static';
import { withPwa } from '@vite-pwa/sveltekit';

function resolveBasePath(value: string | undefined): '' | `/${string}` {
	if (!value) return '';
	if (!value.startsWith('/')) {
		throw new Error(`BASE_PATH must start with "/", got "${value}"`);
	}
	return value as `/${string}`;
}

export default defineConfig({
	plugins: [
		// @vite-pwa/sveltekit v2 (required for SvelteKit 3) wraps the sveltekit() plugin itself,
		// rather than being added alongside it as a separate plugin entry.
		withPwa(
			{
				compilerOptions: {
					// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
					runes: ({ filename }) =>
						filename.split(/[/\\]/).includes('node_modules') ? undefined : true
				},

				// This is a client-only app (Web MIDI, IndexedDB), so it's built as a static SPA.
				// See https://svelte.dev/docs/kit/adapters for more information about adapters.
				adapter: adapter({
					pages: 'build',
					assets: 'build',
					fallback: 'index.html'
				}),

				paths: {
					base: resolveBasePath(process.env.BASE_PATH)
				}
			},
			{
				registerType: 'autoUpdate',
				// This app has no prerendered pages (it's a client-only SPA, see the adapter-static
				// config above), so the plugin's default glob pattern for `prerendered/**/*` never
				// matches anything. `globStrict: false` downgrades that mismatch to a warning instead
				// of a build failure, per https://unplugin-pwa.netlify.app/vite-pwa-workbox/.
				generateSW: {
					globStrict: false
				},
				manifest: {
					name: 'SP-404 MKII FX Controller',
					short_name: 'SP-404 FX',
					description: 'Live MIDI control for the Roland SP-404 MKII effect buses',
					theme_color: '#0c0c0c',
					background_color: '#0c0c0c',
					display: 'standalone',
					icons: [
						{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
						{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' }
					]
				}
			}
		)
	],
	test: {
		expect: { requireAssertions: true },
		setupFiles: ['./src/vitest-setup.ts'],
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
