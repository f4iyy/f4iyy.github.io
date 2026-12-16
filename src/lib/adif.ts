export type AdifRecord = Record<string, string>;

/** Parse an ADIF (.adi) log. Field names are returned in upper case. */
export function parseAdif(text: string): AdifRecord[] {
	const header = /<eoh>/i.exec(text);
	const body = header ? text.slice(header.index + header[0].length) : text;
	const tag = /<(\w+)(?::(\d+)(?::[^>]*)?)?>/g;
	const records: AdifRecord[] = [];
	let record: AdifRecord = {};

	for (let match = tag.exec(body); match; match = tag.exec(body)) {
		const name = match[1].toUpperCase();
		if (name === 'EOR') {
			if (Object.keys(record).length > 0) records.push(record);
			record = {};
		} else if (match[2]) {
			const value = readValue(body.slice(tag.lastIndex), Number(match[2]));
			record[name] = value.trim();
			tag.lastIndex += value.length;
		}
	}
	return records;
}

/** Some loggers count characters, others UTF-8 bytes: they differ on accented text. */
function readValue(rest: string, length: number): string {
	const byChars = rest.slice(0, length);
	if (/^\s*(<|$)/.test(rest.slice(length))) return byChars;
	const bytes = new TextEncoder().encode(byChars).slice(0, length);
	const byBytes = new TextDecoder().decode(bytes);
	return /^\s*(<|$)/.test(rest.slice(byBytes.length)) ? byBytes : byChars;
}
