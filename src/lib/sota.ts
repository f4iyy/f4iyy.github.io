import { type CollectionEntry, getCollection } from 'astro:content';
import { parseAdif } from './adif';

export interface Qso {
	time: string;
	call: string;
	band: string;
	mode: string;
	rstSent: string;
	rstReceived: string;
	/** The other station's summit, for summit-to-summit contacts. */
	s2s?: string;
}

const logs = import.meta.glob<string>('/src/content/sota/*/*.adi', {
	query: '?raw',
	import: 'default',
	eager: true,
});

/** All activations, most recent first. */
export async function getActivations() {
	const entries = await getCollection('sota');
	return entries.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** Contacts from the .adi file(s) stored next to the activation's index.md. */
export function getQsos({ id, filePath, data }: CollectionEntry<'sota'>): Qso[] {
	const folder = `/${filePath}`.replace(/[^/]+$/, '');
	const records = Object.entries(logs)
		.filter(([path]) => path.startsWith(folder))
		.flatMap(([, text]) => parseAdif(text));

	// A day's log may cover several summits: keep only this one's contacts.
	const own = records.filter(
		({ MY_SOTA_REF: ref }) => !ref || ref.toUpperCase() === data.summit.ref,
	);
	if (records.length > 0 && own.length === 0) {
		throw new Error(`SOTA log of "${id}": no contact has MY_SOTA_REF ${data.summit.ref}.`);
	}

	return own
		.sort((a, b) => sortKey(a).localeCompare(sortKey(b)))
		.map((r) => ({
			time: (r.TIME_ON ?? '').replace(/^(\d\d)(\d\d).*$/, '$1:$2'),
			call: r.CALL ?? '',
			band: r.BAND?.toLowerCase() ?? (r.FREQ ? `${r.FREQ} MHz` : ''),
			// "SSB" reads better than USB/LSB, but "FT4" better than its parent mode MFSK
			mode: r.MODE === 'SSB' ? 'SSB' : r.SUBMODE || r.MODE || '',
			rstSent: r.RST_SENT ?? '',
			rstReceived: r.RST_RCVD ?? '',
			s2s: r.SOTA_REF || undefined,
		}));
}

function sortKey(record: Record<string, string>) {
	return `${record.QSO_DATE ?? ''}${record.TIME_ON ?? ''}`;
}

export function formatDate(date: Date) {
	return date.toLocaleDateString('fr-FR', { dateStyle: 'long', timeZone: 'UTC' });
}

/** 200 -> "3 h 20" */
export function formatDuration(minutes: number) {
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;
	if (hours === 0) return `${rest} min`;
	return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`;
}
