// Place any global data in this file.
// You can import this data from anywhere in your site by using the `import` keyword.

export const SITE_TITLE = 'F4IYY blog';
export const SITE_DESCRIPTION = 'Welcome to my website!';

export const GITHUB_URL = 'https://github.com/F4IYY';
export const LINKEDIN_URL = 'https://fr.linkedin.com/in/leopoldvallauri';

// Blog categories: the key is used in URLs and in each post's `category` field.
export const CATEGORIES = {
	antennas: 'Antennas',
	aprs: 'APRS',
	'3d-printing': '3D printing',
} as const;
export type Category = keyof typeof CATEGORIES;
export const ALL_POSTS_LABEL = 'All posts';
