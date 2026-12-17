import { getCollection } from 'astro:content';
import { CATEGORIES, type Category } from '../consts';

/** Categories with at least one post, in the order of CATEGORIES. */
export async function getUsedCategories() {
	const used = new Set((await getCollection('blog')).map(({ data }) => data.category));
	return (Object.keys(CATEGORIES) as Category[]).filter((category) => used.has(category));
}
