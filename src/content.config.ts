import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { CATEGORIES, type Category } from './consts';

const blog = defineCollection({
	// Load Markdown and MDX files in the `src/content/blog/` directory.
	loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
	// Type-check frontmatter using a schema
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			description: z.string(),
			category: z.enum(Object.keys(CATEGORIES) as [Category, ...Category[]]),
			// Transform string to Date object
			pubDate: z.coerce.date(),
			updatedDate: z.coerce.date().optional(),
			heroImage: z.optional(image()),
		}),
});

const friends = defineCollection({
	// One entry per friend, each with a unique `id`.
	loader: file('./src/content/friends.json'),
	schema: ({ image }) =>
		z.object({
			name: z.string(),
			// Sets the card's icon: a single user or a group
			type: z.enum(['operator', 'club']),
			callsign: z.string().optional(),
			url: z.url({ protocol: /^https?$/ }),
			description: z.string(),
			// Path relative to friends.json, e.g. "../assets/friends/name.jpg"
			avatar: z.optional(image()),
		}),
});

const sota = defineCollection({
	// One folder per activation: index.md (data, story and log table) and its photos.
	loader: glob({ base: './src/content/sota', pattern: '*/index.md' }),
	schema: ({ image }) =>
		z.object({
			date: z.coerce.date(),
			callsign: z.string(),
			summit: z.object({
				ref: z
					.string()
					.regex(/^[A-Z0-9]+\/[A-Z0-9]{2}-\d{3}$/, 'Expected a SOTA reference such as F/AM-001'),
				name: z.string(),
				altitude: z.number(), // m
				points: z.number().int().nonnegative(),
				bonus: z.number().int().nonnegative().default(0),
				locator: z.string().optional(),
			}),
			hike: z
				.object({
					start: z.string(),
					distance: z.number(), // km
					ascent: z.number(), // m
					duration: z.number().int(), // minutes, round trip
				})
				.optional(),
			station: z
				.object({
					rig: z.string(),
					antenna: z.string(),
					power: z.number(), // W
				})
				.optional(),
			weather: z.string().optional(),
			cover: image().optional(),
			photos: z.array(z.object({ src: image(), caption: z.string() })).default([]),
		}),
});

export const collections = { blog, friends, sota };
