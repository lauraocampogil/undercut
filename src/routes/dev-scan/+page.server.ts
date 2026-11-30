import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';

// dev only
export const load = () => {
	if (!dev) error(404);
};
