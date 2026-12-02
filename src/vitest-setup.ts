import 'fake-indexeddb/auto';

// The vitest project runs in Node's 'node' environment (no DOM), which has no
// global `localStorage`. Polyfill it with a minimal in-memory Storage so pure
// logic that reads/writes localStorage (e.g. src/lib/param-labels.ts) can be
// unit-tested without pulling in a full DOM environment like jsdom/happy-dom.
if (typeof globalThis.localStorage === 'undefined') {
	const store = new Map<string, string>();
	globalThis.localStorage = {
		getItem: (key: string) => (store.has(key) ? (store.get(key) as string) : null),
		setItem: (key: string, value: string) => void store.set(key, String(value)),
		removeItem: (key: string) => void store.delete(key),
		clear: () => void store.clear(),
		key: (index: number) => Array.from(store.keys())[index] ?? null,
		get length() {
			return store.size;
		}
	} as Storage;
}
