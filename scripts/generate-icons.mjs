import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const svg = readFileSync(new URL('../static/icon.svg', import.meta.url));

for (const size of [192, 512]) {
	await sharp(svg)
		.resize(size, size)
		.png()
		.toFile(fileURLToPath(new URL(`../static/icon-${size}.png`, import.meta.url)));
	console.log(`wrote icon-${size}.png`);
}
