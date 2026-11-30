import { redirect } from '@sveltejs/kit';

// The cover of Undercut: this week's breakdown.
export const load = () => redirect(303, '/app/breakdowns');
