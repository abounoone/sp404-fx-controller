import { del, get, keys, set } from 'idb-keyval';
import type { BusState } from './stores/busState.svelte';

export interface Preset {
	id: string;
	name: string;
	createdAt: number;
	channels: Record<number, BusState>;
}

const KEY_PREFIX = 'sp404-preset:';

export function serializePreset(name: string, channels: Record<number, BusState>): Preset {
	return {
		id: crypto.randomUUID(),
		name,
		createdAt: Date.now(),
		channels: structuredClone(channels)
	};
}

export async function savePreset(
	name: string,
	channels: Record<number, BusState>
): Promise<Preset> {
	const existing = (await listPresets()).find((p) => p.name === name);
	const preset: Preset = existing
		? { ...serializePreset(name, channels), id: existing.id, createdAt: existing.createdAt }
		: serializePreset(name, channels);
	await set(KEY_PREFIX + preset.id, preset);
	return preset;
}

export async function listPresets(): Promise<Preset[]> {
	const allKeys = await keys();
	const presetKeys = allKeys.filter(
		(k): k is string => typeof k === 'string' && k.startsWith(KEY_PREFIX)
	);
	const presets = await Promise.all(presetKeys.map((k) => get<Preset>(k)));
	return presets
		.filter((p): p is Preset => p !== undefined)
		.sort((a, b) => b.createdAt - a.createdAt);
}

export async function loadPresetChannels(id: string): Promise<Record<number, BusState> | null> {
	const preset = await get<Preset>(KEY_PREFIX + id);
	return preset ? preset.channels : null;
}

export async function deletePreset(id: string): Promise<void> {
	await del(KEY_PREFIX + id);
}
