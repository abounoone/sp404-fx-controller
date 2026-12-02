export const DEFAULT_CTRL_LABELS = ['Ctrl 1', 'Ctrl 2', 'Ctrl 3', 'Ctrl 4', 'Ctrl 5', 'Ctrl 6'];

export interface LabelOverrides {
	[channelGroup: string]: { [effectName: string]: string[] };
}

const STORAGE_KEY = 'sp404-param-label-overrides';

export function loadOverrides(): LabelOverrides {
	const raw = localStorage.getItem(STORAGE_KEY);
	if (!raw) return {};
	try {
		return JSON.parse(raw) as LabelOverrides;
	} catch {
		return {};
	}
}

export function saveOverrides(overrides: LabelOverrides): void {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
}

export function labelsFor(
	channelKey: string,
	effectName: string,
	overrides: LabelOverrides
): string[] {
	const override = overrides[channelKey]?.[effectName];
	if (override && override.length === 6) return override;
	return DEFAULT_CTRL_LABELS;
}

export function setLabelOverride(
	overrides: LabelOverrides,
	channelKey: string,
	effectName: string,
	labels: string[]
): LabelOverrides {
	return {
		...overrides,
		[channelKey]: { ...(overrides[channelKey] ?? {}), [effectName]: labels }
	};
}
