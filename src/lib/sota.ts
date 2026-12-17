import { type CollectionEntry, getCollection } from 'astro:content';
import { type AdifRecord, parseAdif } from './adif';

export interface Qso {
	time: string;
	call: string;
	band: string;
	mode: string;
	/** The other station's summit, for summit-to-summit contacts. */
	s2s: string;
}

const adifLogs = import.meta.glob<string>('/src/content/sota/*/*.{adi,ADI,adif,ADIF}', {
	query: '?raw',
	import: 'default',
	eager: true,
});

/** All activations, most recent first. */
export async function getActivations() {
	const entries = await getCollection('sota');
	return entries.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const ALL_ACTIVATIONS_LABEL = 'All activations';

export function getYear({ data }: CollectionEntry<'sota'>) {
	return data.date.getUTCFullYear();
}

/** Years with at least one activation, in the order of the given list. */
export function getYears(activations: CollectionEntry<'sota'>[]) {
	return [...new Set(activations.map(getYear))];
}

/**
 * Contacts of an activation, from one of two sources: the Markdown log table in
 * its index.md, or the ADIF file(s) stored next to it.
 */
export function getLog(entry: CollectionEntry<'sota'>): { source: 'table' | 'adif'; qsos: Qso[] } {
	const folder = `/${entry.filePath}`.replace(/[^/]+$/, '');
	const files = Object.entries(adifLogs).filter(([path]) => path.startsWith(folder));
	const table = readTable(entry.body ?? '');

	if (table && files.length > 0) {
		throw new Error(
			`SOTA activation "${entry.id}" has both a log table and an ADIF file: keep only one.`,
		);
	}
	if (table) return { source: 'table', qsos: table };
	if (files.length > 0) {
		const records = files.flatMap(([, text]) => parseAdif(text));
		return { source: 'adif', qsos: readAdif(records, entry) };
	}
	throw new Error(
		`SOTA activation "${entry.id}" has no log: add a table with an "Callsign" column to index.md, or an ADIF file next to it.`,
	);
}

/** The Markdown table with an "Callsign" column, if there is one. */
function readTable(body: string): Qso[] | undefined {
	const rows = body
		.split(/\r?\n/)
		.filter((line) => line.trim().startsWith('|'))
		.map((line) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim()));
	const start = rows.findIndex((row) => row.includes('Callsign'));
	if (start === -1) return undefined;

	const header = rows[start];
	const cell = (row: string[], name: string) => row[header.indexOf(name)] ?? '';
	// Skip the header and the |---| separator
	return rows.slice(start + 2).map((row) => ({
		time: cell(row, 'UTC'),
		call: cell(row, 'Callsign'),
		band: cell(row, 'Band'),
		mode: cell(row, 'Mode'),
		s2s: cell(row, 'S2S'),
	}));
}

function readAdif(records: AdifRecord[], { id, data }: CollectionEntry<'sota'>): Qso[] {
	// A day's log may cover several summits: keep only this one's contacts.
	const own = records.filter(
		({ MY_SOTA_REF: ref }) => !ref || ref.toUpperCase() === data.summit.ref,
	);
	if (own.length === 0) {
		throw new Error(
			`SOTA activation "${id}": its ADIF file has no contact for ${data.summit.ref} (MY_SOTA_REF).`,
		);
	}

	const sortKey = (r: AdifRecord) => `${r.QSO_DATE ?? ''}${r.TIME_ON ?? ''}`;
	return own
		.sort((a, b) => sortKey(a).localeCompare(sortKey(b)))
		.map((r) => ({
			time: (r.TIME_ON ?? '').replace(/^(\d\d)(\d\d).*$/, '$1:$2'),
			call: r.CALL ?? '',
			band: r.BAND?.toLowerCase() || getBand(Number(r.FREQ)),
			// "SSB" reads better than USB/LSB, but "FT4" better than its parent mode MFSK
			mode: r.MODE === 'SSB' ? 'SSB' : r.SUBMODE || r.MODE || '',
			s2s: r.SOTA_REF ?? '',
		}));
}

/** Band limits in MHz, for loggers that only write the frequency. */
const BANDS: [name: string, from: number, to: number][] = [
	['160m', 1.8, 2],
	['80m', 3.5, 4],
	['60m', 5.06, 5.45],
	['40m', 7, 7.3],
	['30m', 10.1, 10.15],
	['20m', 14, 14.35],
	['17m', 18.068, 18.168],
	['15m', 21, 21.45],
	['12m', 24.89, 24.99],
	['10m', 28, 29.7],
	['6m', 50, 54],
	['4m', 69.9, 71],
	['2m', 144, 148],
	['70cm', 420, 450],
	['23cm', 1240, 1300],
	['13cm', 2300, 2450],
];

function getBand(mhz: number) {
	return BANDS.find(([, from, to]) => mhz >= from && mhz <= to)?.[0] ?? '';
}

export function formatDate(date: Date) {
	return date.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
}

/** 200 -> "3 h 20 min" */
export function formatDuration(minutes: number) {
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;
	if (hours === 0) return `${rest} min`;
	return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}
