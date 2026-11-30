import { redirect } from '@sveltejs/kit';

// "Add your product" became "Launch your app" (verify it, tell the story, get the case study).
export const load = ({ url }) => redirect(308, `/app/launch${url.search}`);
