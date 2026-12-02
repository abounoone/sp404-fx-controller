interface MIDIOutput {
	id: string;
	name: string | null;
	send(data: number[]): void;
}

interface MIDIAccess {
	outputs: Map<string, MIDIOutput>;
	onstatechange: ((event: Event) => void) | null;
}

interface Navigator {
	requestMIDIAccess(): Promise<MIDIAccess>;
}
