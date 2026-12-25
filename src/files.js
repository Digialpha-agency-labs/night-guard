// Reads the nights and the kept runs from the disk.
import { readFileSync, readdirSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const list = (folder, pattern) => readdirSync(new URL(folder, import.meta.url)).filter((name) => pattern.test(name)).sort();

export const loadNights = () => list('../nights/', /^\d+\.json$/).map((name) => read(`../nights/${name}`));
export const loadRuns = () => list('../runs/', /\.json$/).map((name) => read(`../runs/${name}`));
