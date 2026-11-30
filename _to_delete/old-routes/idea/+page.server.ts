import { redirect } from '@sveltejs/kit';
// the idea of the day lives in the app now
export const load = () => redirect(307, '/app/idea');
