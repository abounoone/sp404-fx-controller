import { beforeEach, describe, expect, it } from 'vitest';
import { clear } from 'idb-keyval';
import { initialAllBusState } from './stores/busState.svelte';
import { deletePreset, listPresets, loadPresetChannels, savePreset, serializePreset } from './presets';

describe('serializePreset', () => {
	it('generates an id, a name, a timestamp, and a deep clone of the channels', () => {
		const channels = initialAllBusState();
		const preset = serializePreset('Live set A', channels);
		expect(preset.name).toBe('Live set A');
		expect(typeof preset.id).toBe('string');
		expect(preset.id.length).toBeGreaterThan(0);
		expect(typeof preset.createdAt).toBe('number');
		expect(preset.channels).toEqual(channels);
		expect(preset.channels).not.toBe(channels);
	});
});

describe('preset storage', () => {
	beforeEach(async () => {
		await clear();
	});

	it('savePreset then listPresets returns it, newest first', async () => {
		const channels = initialAllBusState();
		await savePreset('First', channels);
		await new Promise((resolve) => setTimeout(resolve, 2));
		await savePreset('Second', channels);

		const presets = await listPresets();
		expect(presets.map((p) => p.name)).toEqual(['Second', 'First']);
	});

	it('loadPresetChannels returns the saved channel state', async () => {
		const channels = initialAllBusState();
		channels[2].effectIndex = 15;
		const saved = await savePreset('Custom', channels);

		const loaded = await loadPresetChannels(saved.id);
		expect(loaded?.[2].effectIndex).toBe(15);
	});

	it('loadPresetChannels returns null for an unknown id', async () => {
		expect(await loadPresetChannels('does-not-exist')).toBeNull();
	});

	it('deletePreset removes it from listPresets', async () => {
		const channels = initialAllBusState();
		const saved = await savePreset('ToDelete', channels);
		await deletePreset(saved.id);
		const presets = await listPresets();
		expect(presets.find((p) => p.id === saved.id)).toBeUndefined();
	});

	it('savePreset overwrites an existing preset with the same name instead of duplicating it', async () => {
		const channels = initialAllBusState();
		const first = await savePreset('MySet', channels);
		channels[1].effectIndex = 10;
		const second = await savePreset('MySet', channels);

		expect(second.id).toBe(first.id);
		const presets = await listPresets();
		expect(presets.filter((p) => p.name === 'MySet')).toHaveLength(1);
		expect((await loadPresetChannels(second.id))?.[1].effectIndex).toBe(10);
	});
});
