import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';
// dev only: "Add your product" with sample data
export const load = ({ url }) => {
	if (!dev) error(404);
	const step = url.searchParams.get('step') ?? 'found';
	return {
		lang: 'es',
		site: 'https://getundercut.app',
		prefill: '',
		pending: step === 'start' ? null : { slug: 'tiimo', name: 'Tiimo', icon: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/2b/f8/65/2bf865c2-63be-1f0a-a42a-d5c7c2e3fbfa/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/100x100bb.jpg', genre: 'Productivity', domain: step === 'nodomain' ? null : 'tiimoapp.com', input: 'tiimo', email: step === 'sent' ? 'laura@tiimoapp.com' : undefined, x: 0, tag: '<meta name="undercut-verify" content="3f9a2c71b0d84e55a1c2">' },
		mine: step === 'story' ? [{ slug: 'tiimo', name: 'Tiimo', icon: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/2b/f8/65/2bf865c2-63be-1f0a-a42a-d5c7c2e3fbfa/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/100x100bb.jpg', at: '', happy: 64, story: null, domain: 'tiimoapp.com' }] : [],
		account: { name: 'Laura' }
	};
};
