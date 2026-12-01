<script lang="ts">
	import Loading from '#lib/components/Loading.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { reveal } from '#lib/motion.ts';
	import { figureOf, formatRange, type Estimate } from '#lib/estimate.ts';
	import LaunchBox from '#lib/components/LaunchBox.svelte';
	import { invalidateAll } from '$app/navigation';
	import { onMount } from 'svelte';
	let { data, form = null } = $props();
	type Lang = 'en' | 'fr' | 'es';
	const lang = $derived(((data.lang as Lang) ?? 'en') as Lang);
	const DICT = {
		en: {
			back: '← All case studies', site: 'Website', store: 'Store page', researched: (n: number) => `Researched by Undercut from ${n} public sources: the team didn’t write this page.`, researchedNone: 'Researched by Undercut from public data: the team didn’t write this page.', yours: 'Is this your app? Tell your story', toldBy: (n: string) => `Told by the founder, ${n}`,
			gapKind: { gap: 'The gap: asked for in 3 of the 4 apps', angle: 'The gap: what no app here does yet' }, gapWho: 'Who would switch', usersT: 'What its users say', gapFinding: 'Looking for the gap in this market…', shared: 'Asked for in several apps', sec: { walk: 'The walkthrough', why: 'Why it works', money: 'Revenue', growth: 'Growth', marketing: 'Marketing', brand: 'Brand', product: 'Product', users: 'Users', market: 'Market', gap: 'The gap', apply: 'Apply it' }, why: 'Why it works', apply: 'Apply it to your app', applySub: 'What you can copy for your own app, step by step.', ep: (n: number) => `Breakdown #${n}`, nav: { overview: 'Overview', why: 'Why it works', apply: 'Apply it', money: 'Revenue', growth: 'Growth', marketing: 'Marketing', brand: 'Brand', product: 'Product', walk: 'Walkthrough', users: 'Users', market: 'Market', gap: 'The gap', sources: 'Sources' },
			revenue: 'Revenue', verified: 'Verified on TrustMRR', reported: 'As reported by', declared: 'Declared by the founder', noRevenue: 'No public revenue found', installs: 'Downloads (Google Play)', ratings: 'Ratings', grossing: 'Top Grossing (US)', inGenre: (g: string) => `in ${g}`, notTop: 'Not in the top 200', founded: 'Founded',
			researching: 'Reading public sources about this app (founder interviews, articles, its blog)… This takes about 30 seconds, the page updates by itself.', nothing: 'Public sources say little about this app yet: below is what the stores and its website show.',
			money: 'How it makes money', pricingFree: 'Free to download', iap: 'In-app purchases', paid: 'Paid app', pricingPage: 'Pricing page', isMoney: 'Is there money in this market?', mStrong: 'Yes: people pay in this market.', mSome: 'Some apps charge: there is a paying public.', mWeak: 'Mostly free apps: it’s hard to charge here.', mUnknown: 'Not enough store data to say.', mSub: (c: number, k: number, g: number) => `${c} of ${k} apps charge · ${g} in the Top Grossing`,
			growth: 'How it grew', team: 'Team', marketing: 'What it does exactly in marketing', detected: 'Channels linked from its website', noMarketing: 'No channel found.',
			brand: 'Brand identity', headline: 'Headline on its website', cta: 'Main button', colors: 'Colors', fonts: 'Fonts', noBrand: 'Its website couldn’t be read.',
			product: 'How it looks', tools: 'What it runs on', noTools: 'Nothing detected on its homepage.',
			loves: 'What users love', asks: 'What users hate (bad reviews)', market: 'The 4 main apps of this market, side by side', rows: { installs: 'Downloads', rating: 'Rating', charges: 'Charges', grossing: 'Top Grossing', channels: 'Channels', ask: 'Most asked for' }, free: 'Free', soon: 'being read…',
			gap: 'The gap in this market', gapText: 'Users ask for it in at least 3 of these 4 apps: nobody does it well yet.', noGap: 'No clear gap: each app has its own problems. The asks above are still real ideas.', start: 'Start this idea', explore: 'Analyse it with its competitors',
			prompts: 'Prompts to use it', promptsSub: 'Copy them into ChatGPT, Claude, Cursor or Lovable. They carry the real data of this page.', copy: 'Copy', copied: 'Copied ✓', pBuild: 'Build a better version', pLanding: 'Write your landing page', pUsers: 'Find your first 100 users',
			sources: 'Sources', storesSrc: 'App Store, Google Play and the product’s own website (detected automatically).', gateTitle: 'Create a free account to keep reading.', gateText: 'You read your free case studies. Undercut breaks down real apps: how they make money, how they grow, what they run on, and the gap nobody fills yet.', signup: 'Create a free account', login: 'Log in', join: 'Join the list', email: 'you@email.com', updated: 'Updated'
		},
		fr: {
			back: '← Toutes les études de cas', site: 'Site web', store: 'Page du store', researched: (n: number) => `Étudié par Undercut à partir de ${n} sources publiques : l’équipe n’a pas écrit cette page.`, researchedNone: 'Étudié par Undercut à partir de données publiques : l’équipe n’a pas écrit cette page.', yours: 'C’est votre app ? Racontez votre histoire', toldBy: (n: string) => `Raconté par le fondateur, ${n}`,
			gapKind: { gap: 'Le trou : demandé dans 3 apps sur 4', angle: 'Le trou : ce qu’aucune app ne fait encore' }, gapWho: 'Qui changerait', usersT: 'Ce que disent ses utilisateurs', gapFinding: 'On cherche le trou de ce marché…', shared: 'Demandé dans plusieurs apps', sec: { walk: 'Le parcours', why: 'Pourquoi ça marche', money: 'Revenus', growth: 'Croissance', marketing: 'Marketing', brand: 'Marque', product: 'Produit', users: 'Utilisateurs', market: 'Marché', gap: 'Le trou', apply: 'L’appliquer' }, why: 'Pourquoi ça marche', apply: 'L’appliquer à votre app', applySub: 'Ce que vous pouvez copier pour votre app, étape par étape.', ep: (n: number) => `Breakdown n° ${n}`, nav: { overview: 'Résumé', why: 'Pourquoi', apply: 'L’appliquer', money: 'Revenus', growth: 'Croissance', marketing: 'Marketing', brand: 'Marque', product: 'Produit', walk: 'Le parcours', users: 'Utilisateurs', market: 'Marché', gap: 'Le trou', sources: 'Sources' },
			revenue: 'Revenus', verified: 'Vérifié sur TrustMRR', reported: 'Selon', declared: 'Déclaré par le fondateur', noRevenue: 'Aucun revenu public trouvé', installs: 'Téléchargements (Google Play)', ratings: 'Notes', grossing: 'Top Grossing (US)', inGenre: (g: string) => `en ${g}`, notTop: 'Hors du top 200', founded: 'Fondée',
			researching: 'On lit les sources publiques sur cette app (interviews du fondateur, articles, son blog)… Environ 30 secondes, la page se met à jour toute seule.', nothing: 'Les sources publiques disent encore peu de choses sur cette app : voici ce que montrent les stores et son site.',
			money: 'Comment elle gagne de l’argent', pricingFree: 'Gratuite au téléchargement', iap: 'Achats intégrés', paid: 'App payante', pricingPage: 'Page des prix', isMoney: 'Y a-t-il de l’argent dans ce marché ?', mStrong: 'Oui : les gens paient dans ce marché.', mSome: 'Certaines apps font payer : il y a un public qui paie.', mWeak: 'Surtout des apps gratuites : difficile de faire payer ici.', mUnknown: 'Pas assez de données des stores pour le dire.', mSub: (c: number, k: number, g: number) => `${c} apps sur ${k} font payer · ${g} dans le Top Grossing`,
			growth: 'Comment elle a grandi', team: 'Équipe', marketing: 'Ce qu’elle fait exactement en marketing', detected: 'Canaux liés depuis son site', noMarketing: 'Aucun canal trouvé.',
			brand: 'Identité de marque', headline: 'Titre de son site', cta: 'Bouton principal', colors: 'Couleurs', fonts: 'Polices', noBrand: 'Son site n’a pas pu être lu.',
			product: 'À quoi ça ressemble', tools: 'Avec quoi elle est faite', noTools: 'Rien détecté sur sa page d’accueil.',
			loves: 'Ce que les utilisateurs adorent', asks: 'Ce que les utilisateurs détestent (avis négatifs)', market: 'Les 4 principales apps de ce marché, côte à côte', rows: { installs: 'Téléchargements', rating: 'Note', charges: 'Fait payer', grossing: 'Top Grossing', channels: 'Canaux', ask: 'Le plus demandé' }, free: 'Gratuite', soon: 'en lecture…',
			gap: 'Le trou de ce marché', gapText: 'Demandé dans au moins 3 de ces 4 apps : personne ne le fait bien.', noGap: 'Pas de trou net : chaque app a ses propres problèmes. Les demandes ci-dessus restent de vraies idées.', start: 'Lancer cette idée', explore: 'L’analyser avec ses concurrents',
			prompts: 'Des prompts pour s’en servir', promptsSub: 'Copiez-les dans ChatGPT, Claude, Cursor ou Lovable. Ils contiennent les vraies données de cette page.', copy: 'Copier', copied: 'Copié ✓', pBuild: 'Construire une meilleure version', pLanding: 'Écrire votre landing page', pUsers: 'Trouver vos 100 premiers utilisateurs',
			sources: 'Sources', storesSrc: 'App Store, Google Play et le site du produit (détectés automatiquement).', gateTitle: 'Créez un compte gratuit pour continuer à lire.', gateText: 'Vous avez lu vos études gratuites. Undercut décortique de vraies apps : comment elles gagnent de l’argent, comment elles grandissent, leurs outils, et le trou que personne ne comble.', signup: 'Créer un compte gratuit', login: 'Se connecter', join: 'Rejoindre la liste', email: 'vous@email.com', updated: 'Mis à jour'
		},
		es: {
			back: '← Todos los case studies', site: 'Web', store: 'Ficha en la tienda', researched: (n: number) => `Investigado por Undercut con ${n} fuentes públicas: el equipo no ha escrito esta página.`, researchedNone: 'Investigado por Undercut con datos públicos: el equipo no ha escrito esta página.', yours: '¿Es tu app? Cuenta tu historia', toldBy: (n: string) => `Contado por el founder, ${n}`,
			gapKind: { gap: 'El hueco: lo piden en 3 de las 4 apps', angle: 'El hueco: lo que ninguna app hace todavía' }, gapWho: 'Quién se cambiaría', usersT: 'Lo que dicen sus usuarios', gapFinding: 'Buscando el hueco de este mercado…', shared: 'Lo piden en varias apps', sec: { walk: 'El recorrido', why: 'Por qué funciona', money: 'Ingresos', growth: 'Crecimiento', marketing: 'Marketing', brand: 'Marca', product: 'Producto', users: 'Usuarios', market: 'Mercado', gap: 'El hueco', apply: 'Aplícalo' }, why: 'Por qué funciona', apply: 'Aplícalo a tu app', applySub: 'Lo que puedes copiar para tu propia app, paso a paso.', ep: (n: number) => `Breakdown #${n}`, nav: { overview: 'Resumen', why: 'Por qué funciona', apply: 'Aplícalo', money: 'Ingresos', growth: 'Crecimiento', marketing: 'Marketing', brand: 'Marca', product: 'Producto', walk: 'El recorrido', users: 'Usuarios', market: 'Mercado', gap: 'El hueco', sources: 'Fuentes' },
			revenue: 'Ingresos', verified: 'Verificado en TrustMRR', reported: 'Según', declared: 'Declarado por el founder', noRevenue: 'No encontramos ingresos públicos', installs: 'Descargas (Google Play)', ratings: 'Valoraciones', grossing: 'Top Grossing (EE. UU.)', inGenre: (g: string) => `en ${g}`, notTop: 'Fuera del top 200', founded: 'Fundada',
			researching: 'Estamos leyendo fuentes públicas sobre esta app (entrevistas al founder, artículos, su blog)… Tarda unos 30 segundos y la página se actualiza sola.', nothing: 'Las fuentes públicas todavía dicen poco de esta app: abajo tienes lo que muestran las tiendas y su web.',
			money: 'Cómo gana dinero', pricingFree: 'Descarga gratis', iap: 'Compras dentro de la app', paid: 'App de pago', pricingPage: 'Página de precios', isMoney: '¿Hay dinero en este mercado?', mStrong: 'Sí: la gente paga en este mercado.', mSome: 'Algunas apps cobran: hay un público que paga.', mWeak: 'Casi todas son gratis: aquí es difícil cobrar.', mUnknown: 'No hay datos suficientes de las tiendas para saberlo.', mSub: (c: number, k: number, g: number) => `${c} de ${k} apps cobran · ${g} en el Top Grossing`,
			growth: 'Cómo creció', team: 'Equipo', marketing: 'Qué hace exactamente en marketing', detected: 'Canales enlazados desde su web', noMarketing: 'No encontramos canales.',
			brand: 'Identidad de marca', headline: 'El titular de su web', cta: 'Botón principal', colors: 'Colores', fonts: 'Tipografías', noBrand: 'No pudimos leer su web.',
			product: 'Cómo se ve', tools: 'Con qué está hecha', noTools: 'No detectamos nada en su página de inicio.',
			loves: 'Lo que aman sus usuarios', asks: 'Lo que odian sus usuarios (malas reseñas)', market: 'Las 4 apps principales de este mercado, comparadas', rows: { installs: 'Descargas', rating: 'Valoración', charges: 'Cobra', grossing: 'Top Grossing', channels: 'Canales', ask: 'Lo que más piden' }, free: 'Gratis', soon: 'leyendo…',
			gap: 'El hueco de este mercado', gapText: 'Lo piden en al menos 3 de estas 4 apps: nadie lo hace bien todavía.', noGap: 'No hay un hueco claro: cada app tiene sus propios problemas. Lo que piden arriba siguen siendo ideas reales.', start: 'Empieza esta idea', explore: 'Analizarla con sus competidores',
			prompts: 'Prompts para usarlo', promptsSub: 'Cópialos en ChatGPT, Claude, Cursor o Lovable. Llevan los datos reales de esta página.', copy: 'Copiar', copied: 'Copiado ✓', pBuild: 'Construir una versión mejor', pLanding: 'Escribir tu landing page', pUsers: 'Conseguir tus primeros 100 usuarios',
			sources: 'Fuentes', storesSrc: 'App Store, Google Play y la propia web del producto (detectado automáticamente).', gateTitle: 'Crea una cuenta gratis para seguir leyendo.', gateText: 'Ya leíste tus case studies gratis. Undercut desmonta apps reales: cómo ganan dinero, cómo crecen, con qué están hechas y el hueco que nadie llena todavía.', signup: 'Crear una cuenta gratis', login: 'Iniciar sesión', join: 'Apuntarme a la lista', email: 'tu@email.com', updated: 'Actualizado'
		}
	};
	const L = $derived(DICT[lang]);
	const bd = $derived(data.bd);
	const R = $derived(data.research);
	const big = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));
	const host = (u: string) => {
		try {
			return new URL(u).hostname.replace(/^www\./, '');
		} catch {
			return u;
		}
	};
	const toolKinds = $derived(bd ? [...new Set(bd.tools.map((x) => x.kind))].map((k) => ({ kind: k, items: bd.tools.filter((x) => x.kind === k) })) : []);
	const maxGap = $derived(Math.max(1, ...data.gaps.flatMap((g) => g.counts)));
	const maxAsk = $derived(Math.max(1, ...data.asks.map((x) => x.n)));
	const exploreHref = $derived(data.waitlist ? '/waitlist' : `/app/analyses?mode=own&url=${encodeURIComponent(data.app.url && /^https?:/.test(data.app.url) ? data.app.url : data.app.name)}`);
	// the page refreshes by itself while the research is being made
	onMount(() => {
		if ((data.researched && data.gapIdea && !data.pending) || data.gate) return;
		let n = 0;
		const t = setInterval(async () => {
			n++;
			await invalidateAll();
			if ((data.researched && data.gapIdea && !data.pending) || n > 15) clearInterval(t);
		}, 6000);
		return () => clearInterval(t);
	});
	let copied = $state('');
	const copy = (id: string, text: string) => navigator.clipboard?.writeText(text).then(() => ((copied = id), setTimeout(() => (copied = ''), 1600)));
	const E = $derived(
		{
			en: { others: 'What public sources say', label: 'Undercut estimate', how: 'How we calculate it', free: 'Free, nothing to buy in the app', basis: (b: Estimate['basis']) => b.giant ? `One of the biggest apps in the world (${b.downloads ? `${big(b.downloads)}+ downloads` : `${big(b.ratings ?? 0)} ratings`}${b.rank ? `, #${b.rank} Top Grossing` : ''}). Its revenue is a large company’s: we only say it is over $1M a month.` : b.from === 'grossing' ? `From its rank: #${b.rank} in Top Grossing (US) in its category. Apps at that rank usually make this range a month (gross, before the store’s cut). An estimate, not a figure from the company.` : `${b.downloads ? `${big(b.downloads)}+ downloads on Google Play (×1–1.8 for the App Store)` : `${big(b.ratings ?? 0)} ratings (about 1 in 50–100 users rates)`}, over ${b.months} months on the store${b.price ? `, at ${b.price}` : ''}. ${!b.paid ? 'For subscriptions: 2.5–4% of new users pay and stay 4–6 months.' : ''} An estimate, not a figure from the company.` },
			fr: { others: 'Ce que disent les sources publiques', label: 'Estimation Undercut', how: 'Comment on la calcule', free: 'Gratuite, rien à acheter dans l’app', basis: (b: Estimate['basis']) => b.giant ? `L’une des plus grosses apps du monde (${b.downloads ? `${big(b.downloads)}+ téléchargements` : `${big(b.ratings ?? 0)} notes`}${b.rank ? `, #${b.rank} du Top Grossing` : ''}). Ses revenus sont ceux d’une grande entreprise : on dit seulement qu’ils dépassent 1 M$ par mois.` : b.from === 'grossing' ? `D’après son rang : #${b.rank} du Top Grossing (US) dans sa catégorie. Les apps à ce rang font en général cette fourchette par mois (brut, avant la part du store). Une estimation, pas un chiffre de l’entreprise.` : `${b.downloads ? `${big(b.downloads)}+ téléchargements sur Google Play (×1–1,8 pour l’App Store)` : `${big(b.ratings ?? 0)} notes (environ 1 utilisateur sur 50–100 note)`}, sur ${b.months} mois sur le store${b.price ? `, à ${b.price}` : ''}. ${!b.paid ? 'Pour les abonnements : 2,5–4 % des nouveaux utilisateurs paient et restent 4–6 mois.' : ''} Une estimation, pas un chiffre de l’entreprise.` },
			es: { others: 'Lo que dicen las fuentes públicas', label: 'Estimación Undercut', how: 'Cómo la calculamos', free: 'Gratis, no se compra nada en la app', basis: (b: Estimate['basis']) => b.giant ? `Una de las apps más grandes del mundo (${b.downloads ? `${big(b.downloads)}+ descargas` : `${big(b.ratings ?? 0)} valoraciones`}${b.rank ? `, #${b.rank} en Top Grossing` : ''}). Sus ingresos son los de una gran empresa: solo decimos que superan 1 M$ al mes.` : b.from === 'grossing' ? `Por su puesto: #${b.rank} en el Top Grossing (EE. UU.) de su categoría. Las apps en ese puesto suelen ingresar este rango al mes (bruto, antes de la comisión de la tienda). Es una estimación, no una cifra de la empresa.` : `${b.downloads ? `${big(b.downloads)}+ descargas en Google Play (×1–1,8 por el App Store)` : `${big(b.ratings ?? 0)} valoraciones (más o menos 1 de cada 50–100 usuarios valora)`}, en ${b.months} meses en la tienda${b.price ? `, a ${b.price}` : ''}. ${!b.paid ? 'Para suscripciones: paga un 2,5–4 % de los usuarios nuevos y se quedan 4–6 meses.' : ''} Es una estimación, no una cifra de la empresa.` }
		}[lang]
	);
	const WK = $derived(
		{
			en: { title: 'The app, screen by screen', sub: 'What to copy and what to avoid, in the order people use it.', copy: 'Copy it', avoid: 'Avoid it', note: 'From the real screenshots of its store page. We only describe what we can see on them.', making: 'Walking through the app screen by screen…' },
			fr: { title: 'L’app, écran par écran', sub: 'Ce qu’il faut copier et ce qu’il faut éviter, dans l’ordre où on l’utilise.', copy: 'À copier', avoid: 'À éviter', note: 'D’après les vraies captures de sa page du store. On décrit seulement ce qu’on y voit.', making: 'On parcourt l’app écran par écran…' },
			es: { title: 'La app, pantalla a pantalla', sub: 'Lo que hay que copiar y lo que hay que evitar, en el orden en que se usa.', copy: 'Cópialo', avoid: 'Evítalo', note: 'Sacado de las capturas reales de su ficha en la tienda. Solo describimos lo que se ve en ellas.', making: 'Recorriendo la app pantalla a pantalla…' }
		}[lang]
	);
	const fig = $derived(R?.revenue ? figureOf(R.revenue.text, lang) : null);
	const prompts = $derived.by(() => {
		const name = data.app.name;
		const gap = data.gaps[0]?.label ?? data.asks[0]?.label ?? '';
		const asks = data.asks.slice(0, 5).map((x) => `- ${x.label} (${x.n})`).join('\n');
		const loves = data.loves.slice(0, 3).map((x) => `- ${x.label}`).join('\n');
		const money = (R?.money ?? []).slice(0, 4).map((f) => `- ${f.text}`).join('\n');
		const channels = (R?.channels ?? []).slice(0, 5).map((c) => `- ${c.channel}: ${c.what}`).join('\n');
		const charge = (x: { charges: string | null; price: string | null; iap: string | null }) => ({ en: { paid: `paid ${x.price}`, iap: `in-app purchases ${x.iap || ''}`, free: 'free', none: 'unknown' }, fr: { paid: `payante ${x.price}`, iap: `achats intégrés ${x.iap || ''}`, free: 'gratuite', none: 'inconnu' }, es: { paid: `de pago ${x.price}`, iap: `compras en la app ${x.iap || ''}`, free: 'gratis', none: 'desconocido' } })[lang][(x.charges ?? 'none') as 'paid' | 'iap' | 'free' | 'none'];
		const mk = (data.money?.apps ?? []).map((x) => `- ${x.name}: ${charge(x)}${x.installs ? `, ${x.installs}` : ''}${x.grossing ? `, #${x.grossing.rank} Top Grossing (${x.grossing.genre})` : ''}`).join('\n') || '-';
		const g = gap || data.asks[0]?.label || '';
		const three = data.asks.slice(0, 3).map((x) => x.label).join('; ');
		const P = {
			en: [
				`I want to build a better alternative to ${name} (${data.app.genre}).\n\nWhat its users ask for most, from real reviews:\n${asks || '-'}\n\nThe gap nobody fills in this market: ${gap || '-'}\n\nWhat users love and I must keep:\n${loves || '-'}\n\nHow the market charges:\n${mk}\n${money ? `\nHow ${name} makes money:\n${money}\n` : ''}\nPlan the first version: the 3 features that solve the gap, the screens (onboarding included), the data model and the pricing. Then build it step by step.`,
				`Write the landing page of a new app that does what ${name} users keep asking for: ${g}.\nUse the users' own words from these real asks:\n${asks || '-'}\n${bd?.brand?.headline ? `\n${name}'s headline is "${bd.brand.headline}". Don't copy it: make it clearly different.\n` : ''}\nGive: a headline (max 9 words), a subheadline, 3 benefit blocks, a comparison line against ${name}, an FAQ of 4 questions and one call to action.`,
				`I am launching an app for people who use ${name} (${data.app.genre}) and are unhappy about: ${three || 'its problems'}.\n${channels ? `\nHow ${name} gets its users, from public sources:\n${channels}\n` : ''}\nGive me a 30-day plan to get my first 100 users with no budget: where these unhappy users talk (communities, hashtags, keywords), 5 post ideas, 1 short message I can send, and what to measure each week.`
			],
			fr: [
				`Je veux construire une meilleure alternative à ${name} (${data.app.genre}).\n\nCe que ses utilisateurs demandent le plus, d’après de vrais avis :\n${asks || '-'}\n\nLe manque que personne ne comble dans ce marché : ${gap || '-'}\n\nCe que les utilisateurs aiment et que je dois garder :\n${loves || '-'}\n\nComment le marché fait payer :\n${mk}\n${money ? `\nComment ${name} gagne de l’argent :\n${money}\n` : ''}\nPlanifie la première version : les 3 fonctions qui comblent ce manque, les écrans (onboarding compris), le modèle de données et les prix. Puis construis-la étape par étape.`,
				`Écris la landing page d’une nouvelle app qui fait ce que les utilisateurs de ${name} demandent : ${g}.\nUtilise les mots des utilisateurs, tirés de ces vraies demandes :\n${asks || '-'}\n${bd?.brand?.headline ? `\nLe titre de ${name} est « ${bd.brand.headline} ». Ne le copie pas : fais clairement différent.\n` : ''}\nDonne : un titre (9 mots max), un sous-titre, 3 blocs de bénéfices, une ligne de comparaison avec ${name}, une FAQ de 4 questions et un appel à l’action.`,
				`Je lance une app pour les gens qui utilisent ${name} (${data.app.genre}) et qui se plaignent de : ${three || 'ses problèmes'}.\n${channels ? `\nComment ${name} trouve ses utilisateurs, d’après des sources publiques :\n${channels}\n` : ''}\nDonne-moi un plan de 30 jours pour avoir mes 100 premiers utilisateurs sans budget : où parlent ces utilisateurs mécontents (communautés, hashtags, mots-clés), 5 idées de posts, 1 message court à envoyer, et quoi mesurer chaque semaine.`
			],
			es: [
				`Quiero construir una alternativa mejor a ${name} (${data.app.genre}).\n\nLo que más piden sus usuarios, según reseñas reales:\n${asks || '-'}\n\nEl hueco que nadie cubre en este mercado: ${gap || '-'}\n\nLo que los usuarios aman y debo mantener:\n${loves || '-'}\n\nCómo cobra el mercado:\n${mk}\n${money ? `\nCómo gana dinero ${name}:\n${money}\n` : ''}\nPlanifica la primera versión: las 3 funciones que cubren el hueco, las pantallas (onboarding incluido), el modelo de datos y los precios. Después constrúyela paso a paso.`,
				`Escribe la landing page de una app nueva que hace lo que los usuarios de ${name} piden: ${g}.\nUsa las palabras de los usuarios, sacadas de estas peticiones reales:\n${asks || '-'}\n${bd?.brand?.headline ? `\nEl titular de ${name} es "${bd.brand.headline}". No lo copies: hazlo claramente distinto.\n` : ''}\nDame: un titular (máx. 9 palabras), un subtítulo, 3 bloques de beneficios, una línea de comparación con ${name}, unas FAQ de 4 preguntas y una llamada a la acción.`,
				`Voy a lanzar una app para la gente que usa ${name} (${data.app.genre}) y se queja de: ${three || 'sus problemas'}.\n${channels ? `\nCómo consigue ${name} sus usuarios, según fuentes públicas:\n${channels}\n` : ''}\nDame un plan de 30 días para conseguir mis primeros 100 usuarios sin presupuesto: dónde hablan estos usuarios descontentos (comunidades, hashtags, palabras clave), 5 ideas de posts, 1 mensaje corto que pueda enviar y qué medir cada semana.`
			]
		}[lang];
		return [
			{ id: 'build', title: L.pBuild, text: P[0] },
			{ id: 'landing', title: L.pLanding, text: P[1] },
			{ id: 'users', title: L.pUsers, text: P[2] }
		];
	});
	// each part of the breakdown has its own color, so the page reads at a glance
	const TONE: Record<string, { fg: string; bg: string; icon: string }> = {
		money: { fg: '#1e7a46', bg: '#e3f6ea', icon: '€' },
		growth: { fg: '#1a56db', bg: '#e6efff', icon: '↗' },
		marketing: { fg: '#6a43d6', bg: '#efe9fd', icon: '📣' },
		brand: { fg: '#c2185b', bg: '#fde8f1', icon: '✦' },
		product: { fg: '#b45f06', bg: '#fff0de', icon: '▢' },
		users: { fg: '#c43d3d', bg: '#fde8e8', icon: '♥' },
		market: { fg: '#3f51b5', bg: '#e9ecff', icon: '⚖' },
		apply: { fg: '#8a6100', bg: '#fff1c2', icon: '→' },
		walk: { fg: '#0f766e', bg: '#d9f4ef', icon: '▶' }
	};
	const ADS = $derived({ en: { label: 'See its ads on Meta', text: 'The ads it runs now on Facebook and Instagram (Meta Ad Library).' }, fr: { label: 'Voir ses pubs sur Meta', text: 'Les pubs qu’elle diffuse en ce moment sur Facebook et Instagram (bibliothèque publicitaire de Meta).' }, es: { label: 'Ver sus anuncios en Meta', text: 'Los anuncios que tiene ahora en Facebook e Instagram (biblioteca de anuncios de Meta).' } }[(['en', 'fr', 'es'].includes(data.lang) ? data.lang : 'en') as 'en' | 'fr' | 'es']);
	const adsUrl = $derived(`https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&media_type=all&search_type=keyword_unordered&q=${encodeURIComponent(data.app.name.split(/\s[-–—|:]\s|:/)[0].trim())}`);
	// the breakdown's tabs: 5 parts, only the sections this page has; one part shown at a time
	const PARTS = [
		{ key: 'overview', icon: 'bulb', ids: ['why', 'money', 'growth'] },
		{ key: 'marketing', icon: 'megaphone', ids: ['marketing', 'brand'] },
		{ key: 'product', icon: 'phone', ids: ['product', 'walk'] },
		{ key: 'users', icon: 'chat', ids: ['users', 'market', 'gap'] },
		{ key: 'apply', icon: 'check', ids: ['apply'] }
	];
	const PART_L = $derived(({ en: { overview: 'Overview', marketing: 'Marketing', product: 'Product', users: 'Users & market', apply: 'Apply it' }, fr: { overview: 'Résumé', marketing: 'Marketing', product: 'Produit', users: 'Utilisateurs et marché', apply: 'L’appliquer' }, es: { overview: 'Resumen', marketing: 'Marketing', product: 'Producto', users: 'Usuarios y mercado', apply: 'Aplícalo' } } as const)[lang]);
	let present = $state<string[]>([]);
	let tab = $state('overview');
	const groups = $derived(PARTS.filter((g) => g.ids.some((id) => present.includes(id))).map((g) => ({ ...g, label: PART_L[g.key as keyof typeof PART_L] })));
	onMount(() => {
		present = PARTS.flatMap((g) => g.ids).filter((id) => document.getElementById(id));
	});
	$effect(() => {
		if (groups.length < 2) return;
		const on = PARTS.find((g) => g.key === tab)?.ids ?? [];
		for (const id of PARTS.flatMap((g) => g.ids)) {
			const el = document.getElementById(id);
			if (el) el.style.display = on.includes(id) ? '' : 'none';
		}
	});
	const SEC_ICON: Record<string, string> = { overview: 'book', why: 'bulb', money: 'bill', growth: 'trend', marketing: 'megaphone', brand: 'image', product: 'grid', walk: 'phone', users: 'chat', market: 'target', gap: 'search', apply: 'check' };
	const reviewsFrom = (s: string) => (s === 'googleplay' ? 'Google Play' : s === 'appstore' ? 'App Store' : s);
</script>

<svelte:head>
	<title>{data.app.name}: {L.money.toLowerCase()} · {L.growth.toLowerCase()} · Undercut</title>
	<meta name="description" content={R?.summary ?? `${data.app.name}: ${L.money}, ${L.growth}, ${L.marketing}, ${L.gap}.`} />
	<link rel="canonical" href="https://getundercut.app/p/{data.slug}" />
	<meta property="og:title" content="{data.app.name} · Undercut case study" />
	{#if data.app.icon}<meta property="og:image" content={data.app.icon} />{/if}
	{@html `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: `${data.app.name} case study`, about: { '@type': 'SoftwareApplication', name: data.app.name, applicationCategory: data.app.genre }, dateModified: data.updatedAt, publisher: { '@type': 'Organization', name: 'Undercut' } }).replace(/</g, '\\u003c')}</script>`}
</svelte:head>

{#snippet head(id: string, title: string, sub = '')}
	{@const c = TONE[id] ?? TONE.money}
	<!-- one line: the section's colored icon, then its title (no small uppercase label on top) -->
	<div class="flex flex-col gap-1.5">
		<h2 class="flex items-center gap-3 text-[22px] leading-tight font-semibold tracking-tight"><span class="grid size-9 shrink-0 place-items-center rounded-xl" style="background:{c.bg};color:{c.fg}"><Icon name={SEC_ICON[id] ?? 'book'} size={17} /></span>{title}</h2>
		{#if sub}<p class="text-sm text-muted sm:pl-12">{sub}</p>{/if}
	</div>
{/snippet}

{#snippet chips(src: string[])}
	{#each src as u}<a href={u} target="_blank" rel="noopener nofollow" class="ml-1 inline-flex translate-y-[-1px] items-center rounded-full border border-line bg-white px-2 py-0.5 align-middle text-[11px] text-ink-2 hover:border-black/30">{host(u)}</a>{/each}
{/snippet}

{#snippet quote(q: { text: string; stars: number; source: string; date: string })}
	<blockquote class="rounded-xl bg-tile px-3 py-2 text-sm leading-relaxed text-ink-2">“{q.text}” <span class="text-xs text-muted">· {'★'.repeat(q.stars)} {reviewsFrom(q.source)}</span></blockquote>
{/snippet}

<div class={data.inApp ? '' : 'min-h-dvh bg-[#f6f6f4]'} lang={lang}>
	<div class={data.inApp ? 'flex flex-col gap-6' : 'mx-auto flex max-w-[1100px] flex-col gap-6 px-5 py-6 sm:px-8'}>
		{#if data.inApp}<a href="/app/breakdowns" onclick={(e) => { if (history.length > 1 && document.referrer.startsWith(location.origin)) { e.preventDefault(); history.back(); } }} class="self-start text-sm text-muted hover:text-ink">← {({ en: 'Back', fr: 'Retour', es: 'Volver' } as const)[lang]}</a>{:else}<nav class="flex items-center justify-between"><a href="/" aria-label="Undercut"><Logo /></a><a href="/#top" class="text-sm text-muted hover:text-ink">{L.back}</a></nav>{/if}

		{#if data.told}<p class="rounded-2xl bg-good-bg px-5 py-3.5 text-sm font-medium text-good">✓ {{ en: 'Your story is live on this case study. Share the link!', fr: 'Votre histoire est en ligne sur cette étude de cas. Partagez le lien !', es: 'Tu historia ya está publicada en este case study. ¡Comparte el enlace!' }[lang]}</p>{/if}

		<!-- header -->
		<header id="overview" class="flex scroll-mt-20 flex-wrap items-start gap-5 pt-4" use:reveal>
			{#if data.app.icon}<img src={data.app.icon} alt="" class="size-20 rounded-[22px] border border-line bg-white" />{/if}
			<div class="min-w-0 flex-1">
				<h1 class="display text-4xl sm:text-5xl">{data.app.name}</h1>
				<p class="mt-1 text-sm text-muted">
					{data.app.genre}{data.app.seller ? ` · ${data.app.seller}` : ''}
					{#if data.app.domain} · <a href="https://{data.app.domain}" target="_blank" rel="noopener nofollow" class="underline">{data.app.domain}</a>{/if}
					{#if data.app.url && /^https?:/.test(data.app.url)} · <a href={data.app.url} target="_blank" rel="noopener nofollow" class="underline">{L.store}</a>{/if}
				</p>
				{#if R?.summary}<p class="mt-3 max-w-3xl text-[17px] leading-relaxed text-ink">{R.summary}</p>{:else if data.desc}<p class="mt-3 max-w-3xl text-ink-2">{data.desc}</p>{/if}
				<p class="mt-3 flex flex-wrap items-center gap-2 text-xs">
					{#if data.story}
						<span class="rounded-full bg-good-bg px-3 py-1 font-medium text-good">✓ {L.toldBy(data.story.name)}</span>
						{#if data.launch?.member}<a href="#launch" class="rounded-full bg-ink px-3 py-1 font-medium text-white">🚀 ▲ {data.launch.votes}{data.launch.rank ? ` · #${data.launch.rank}` : ''}</a>{/if}
					{:else}
						<span class="text-muted">🔎 {R?.sources?.length ? L.researched(R.sources.length) : L.researchedNone}</span>
						<a href="/app/story?slug={data.slug}" class="text-muted underline">{L.yours}</a>
					{/if}
				</p>
			</div>
		</header>

		<!-- the numbers -->
		{#if bd}
			<section class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" use:reveal={{ delay: 80 }}>
				<div class="flex min-w-0 flex-col overflow-hidden rounded-[20px] bg-ink p-5 text-white">
					<p class="text-xs text-white/60">{L.revenue}</p>
					{#if bd.revenue}
						<p class="big mt-1 text-3xl">{figureOf(bd.revenue.lines[0], lang)?.figure ?? bd.revenue.lines[0]}</p>
						{#if bd.revenue.lines[1]}<p class="mt-1 text-xs text-white/60">{bd.revenue.lines[1]}</p>{/if}
						<a href={bd.revenue.url} target="_blank" rel="noopener" class="mt-auto pt-2 text-xs text-[#7cf29a] underline">✓ {L.verified}</a>
					{:else if data.story?.revenue}
						<p class="big mt-1 text-3xl">{data.story.revenue}</p>
						<p class="mt-auto pt-2 text-xs text-white/60">✓ {L.declared}</p>
					{:else if R?.revenue && fig}
						<p class="big mt-1 text-3xl">{fig.figure}</p>
						<p class="mt-1 line-clamp-2 text-xs text-white/60" title={R.revenue.text}>{R.revenue.text}</p>
						<p class="mt-auto pt-2 text-xs text-white/60">{L.reported}</p><p class="mt-1 flex min-w-0 flex-wrap gap-x-2 gap-y-1 text-xs text-white/60">{#each R.revenue.src.slice(0, 2) as u}<a href={u} target="_blank" rel="noopener nofollow" class="max-w-full truncate underline">{host(u)}</a>{/each}{#if R.revenue.src.length > 2}<span>+{R.revenue.src.length - 2}</span>{/if}</p>
					{:else if data.estimate}
						{@const e = data.estimate}
						<p class="big mt-1 text-3xl">{formatRange(e, lang)}</p>
						<p class="mt-1"><span class="rounded-full bg-[#ffd76a] px-2 py-0.5 text-[11px] font-semibold text-black">{E.label}</span></p>
						<details class="mt-auto pt-2 text-xs text-white/60">
							<summary class="cursor-pointer underline">{E.how}</summary>
							<p class="mt-1.5 leading-relaxed">{E.basis(e.basis)}</p>
							{#if R?.revenue}<p class="mt-1.5 leading-relaxed">{E.others}: {R.revenue.text} {#each R.revenue.src.slice(0, 3) as u}<a href={u} target="_blank" rel="noopener nofollow" class="mr-1 break-all underline">{host(u)}</a>{/each}</p>{/if}
						</details>
					{:else if R?.revenue}
						<p class="mt-1.5 line-clamp-3 text-[15px] leading-snug font-medium">{R.revenue.text}</p>
						<p class="mt-auto pt-2 text-xs text-white/60">{L.reported}</p><p class="mt-1 flex min-w-0 flex-wrap gap-x-2 gap-y-1 text-xs text-white/60">{#each R.revenue.src.slice(0, 2) as u}<a href={u} target="_blank" rel="noopener nofollow" class="max-w-full truncate underline">{host(u)}</a>{/each}{#if R.revenue.src.length > 2}<span>+{R.revenue.src.length - 2}</span>{/if}</p>
					{:else}
						<p class="big mt-1 text-3xl">—</p>
						<p class="mt-1 text-xs text-white/60">{bd.pricing.free && !bd.pricing.iap && !bd.pricing.price ? E.free : L.noRevenue}</p>
					{/if}
				</div>
				<div class="card p-5"><p class="text-xs text-muted">{L.installs}</p><p class="big mt-1 text-3xl">{bd.traction.installs ?? '—'}</p>{#if R?.founded}<p class="mt-1 text-xs text-muted">{L.founded} {R.founded}</p>{/if}</div>
				<div class="card p-5"><p class="text-xs text-muted">{L.ratings}</p><p class="big mt-1 text-3xl">{bd.traction.ratings ? big(bd.traction.ratings) : '—'}</p>{#if bd.traction.rating}<p class="mt-0.5 text-xs text-muted">{bd.traction.rating.toFixed(1)}★</p>{/if}</div>
				<div class="card p-5">
					<p class="text-xs text-muted">{L.grossing}</p>
					{#if bd.traction.grossing}<p class="big mt-1 text-3xl">#{bd.traction.grossing.rank}</p><p class="mt-0.5 text-xs text-muted">{L.inGenre(bd.traction.grossing.genre)}</p>{:else if bd.traction.grossingAll}<p class="big mt-1 text-3xl">#{bd.traction.grossingAll}</p>{:else}<p class="mt-1.5 text-[15px] text-ink-2">{L.notTop}</p>{/if}
				</div>
			</section>
		{/if}


		{#if R?.thesis || R?.why?.length}
			<!-- the tabs: the breakdown in 5 parts, one part at a time (no scroll bar, no pills) -->
			{#if groups.length > 1}
				<nav class="flex flex-wrap gap-x-7 gap-y-1 border-b border-line" aria-label="Sections">
					{#each groups as g (g.key)}
						<button class="-mb-px flex items-center gap-2 border-b-2 py-3 text-[15px] transition-colors {tab === g.key ? 'border-ink font-medium text-ink' : 'border-transparent text-muted hover:text-ink'}" onclick={() => (tab = g.key)} aria-pressed={tab === g.key}><Icon name={g.icon} size={16} />{g.label}</button>
					{/each}
				</nav>
			{/if}
			<section id="why" class="flex scroll-mt-20 flex-col gap-5 rounded-[28px] bg-ink p-7 text-white sm:p-10" use:reveal>
				<p class="flex items-center gap-2 text-xs">{#if data.episode}<span class="rounded-full bg-[#ffd76a] px-2.5 py-1 font-semibold text-black">{L.ep(data.episode)}</span>{/if}<span class="font-medium text-white/60 ">{L.why}</span></p>
				{#if R.thesis}<h2 class="max-w-3xl text-[28px] leading-[1.15] font-medium tracking-tight sm:text-[36px]">{R.thesis}</h2>{/if}
				{#if R.why?.length}
					<ol class="grid gap-3 md:grid-cols-3">
						{#each R.why as f, i}
							<li class="flex flex-col gap-2 rounded-2xl bg-white/[0.07] p-5"><span class="big text-2xl text-[#ffd76a]">{i + 1}</span><span class="text-[15px] leading-relaxed text-white/85">{f.text}</span><span class="mt-auto flex flex-wrap gap-1">{#each f.src as u}<a href={u} target="_blank" rel="noopener nofollow" class="rounded-full border border-white/15 px-2 py-0.5 text-[11px] text-white/60 hover:text-white">{host(u)}</a>{/each}</span></li>
						{/each}
					</ol>
				{/if}
			</section>
		{/if}

		{#if data.story}
			<section class="card flex flex-col gap-4 p-6 sm:p-8" use:reveal>
				<p class="flex items-center gap-1.5 text-sm font-medium text-good"><Icon name="check" size={14} />{L.toldBy(data.story.name)}</p>
				{#if data.story.written}
					<h2 class="text-2xl font-medium tracking-tight">{data.story.written.headline}</h2>
					{#each data.story.written.story as para}<p class="max-w-3xl text-[16px] leading-relaxed text-ink-2">{para}</p>{/each}
				{:else if data.story.raw}
					{#each [data.story.raw.started, data.story.raw.firstUsers, data.story.raw.growth].filter(Boolean) as para}<p class="max-w-3xl text-[16px] leading-relaxed text-ink-2">{para}</p>{/each}
				{/if}
				<div class="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-sm">
					<span>— {#if data.story.link}<a href={data.story.link} target="_blank" rel="noopener nofollow" class="font-medium underline">{data.story.name}</a>{:else}<b class="font-medium">{data.story.name}</b>{/if}</span>
					{#if data.story.stack}<span class="text-muted">{L.tools}: <span class="text-ink">{data.story.stack}</span></span>{/if}
				</div>
			</section>
		{/if}

		{#if data.launch?.member}<LaunchBox launch={data.launch} comments={data.comments} member={data.member} founder={data.founder} signedIn={data.signedIn} inApp={Boolean(data.inApp)} {lang} slug={data.slug} app={data.app.name} {form} />{/if}

		{#if !data.gate && !data.researched}
			<div class="rounded-2xl bg-white px-5 py-4"><Loading lines={2} text={L.researching} /></div>
		{:else if !data.gate && !R}
			<p class="rounded-2xl bg-white px-5 py-4 text-sm text-ink-2">{L.nothing}</p>
		{/if}

		<div class="relative flex flex-col gap-6">
			{#if data.gate}
				<div class="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#f6f6f4]/40 to-[#f6f6f4]"></div>
				<div class="relative z-20 mx-auto mt-4 grid w-full max-w-3xl overflow-hidden rounded-[24px] border border-line bg-white shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)] md:grid-cols-[1.1fr_1fr]">
					<div class="flex flex-col gap-4 p-7 sm:p-9">
						<h2 class="text-2xl font-medium tracking-tight">{L.gateTitle}</h2>
						{#if data.waitlist}
							<form method="GET" action="/waitlist" class="flex flex-col gap-2"><input name="email" type="email" required placeholder={L.email} class="input" autocomplete="email" /><button class="btn btn-primary justify-center py-3">{L.join}</button></form>
						{:else}
							<a href="/signup?next={encodeURIComponent(`/p/${data.slug}`)}" class="btn btn-primary justify-center py-3">{L.signup}</a>
							<a href="/login?next={encodeURIComponent(`/p/${data.slug}`)}" class="btn btn-ghost justify-center py-3">{L.login}</a>
						{/if}
					</div>
					<div class="flex flex-col justify-center gap-4 bg-ink p-7 text-white sm:p-9">
						<p class="text-sm font-extrabold tracking-[-0.05em]">undercut</p>
						<p class="text-[15px] leading-relaxed text-white/80">{L.gateText}</p>
						<div class="flex -space-x-2">{#each data.apps as x}{#if x.icon}<img src={x.icon} alt="" class="size-9 rounded-xl border-2 border-ink" />{/if}{/each}</div>
					</div>
				</div>
			{:else}
				<!-- how it makes money -->
				<section id="money" class="card flex scroll-mt-20 flex-col gap-4 p-6 sm:p-8" use:reveal>
					{@render head('money', L.money)}
					{#if R?.money.length}
						<ul class="flex flex-col gap-3">{#each R.money as f}<li class="text-[15px] leading-relaxed">{f.text}{@render chips(f.src)}</li>{/each}</ul>
					{/if}
					{#if bd}
						<div class="flex flex-wrap gap-2 text-sm">
							<span class="rounded-full bg-tile px-3 py-1.5">{bd.pricing.price ? `${L.paid} · ${bd.pricing.price}` : L.pricingFree}</span>
							{#if bd.pricing.iap}<span class="rounded-full bg-tile px-3 py-1.5">{L.iap}{bd.pricing.iap !== 'yes' ? `: ${bd.pricing.iap}` : ''}</span>{/if}
							{#if bd.pricing.page}<a href={bd.pricing.page} target="_blank" rel="noopener nofollow" class="rounded-full bg-tile px-3 py-1.5 underline">{L.pricingPage} ↗</a>{/if}
						</div>
					{/if}
					{#if data.money?.known}
						<p class="border-t border-line pt-4 text-sm"><b class="font-medium {data.money.level === 'strong' ? 'text-good' : data.money.level === 'weak' ? 'text-bad' : ''}">{L.isMoney} {data.money.level === 'strong' ? L.mStrong : data.money.level === 'some' ? L.mSome : data.money.level === 'weak' ? L.mWeak : L.mUnknown}</b> <span class="text-muted">{L.mSub(data.money.charging, data.money.known, data.money.grossing)}</span></p>
					{/if}
				</section>

				<!-- how it grew -->
				{#if R?.growth.length || R?.team}
					<section id="growth" class="card flex scroll-mt-20 flex-col gap-4 p-6 sm:p-8" use:reveal>
						{@render head('growth', L.growth)}
						<ol class="flex flex-col gap-3">{#each R.growth as f, i}<li class="flex gap-3 text-[15px] leading-relaxed"><span class="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-tile text-xs">{i + 1}</span><span>{f.text}{@render chips(f.src)}</span></li>{/each}</ol>
						{#if R.team}<p class="border-t border-line pt-4 text-sm text-ink-2"><b class="font-medium text-ink">{L.team}:</b> {R.team.text}{@render chips(R.team.src)}</p>{/if}
					</section>
				{/if}

				<!-- marketing, exactly -->
				{#if bd}
					<section id="marketing" class="card flex scroll-mt-20 flex-col gap-4 p-6 sm:p-8" use:reveal>
						{@render head('marketing', L.marketing)}
						{#if R?.channels.length}
							<div class="grid gap-3 md:grid-cols-2">
								{#each R.channels as c}
									<div class="rounded-2xl bg-tile p-4">
										<p class="text-sm font-semibold">{c.channel}</p>
										<p class="mt-1 text-[15px] leading-relaxed text-ink-2">{c.what}{@render chips(c.src)}</p>
									</div>
								{/each}
							</div>
						{/if}
						<div class="flex flex-wrap items-center gap-2 text-sm">
							<span class="text-xs text-muted">{L.detected}:</span>
							{#each bd.marketing as m}<a href={m.url} target="_blank" rel="noopener nofollow" class="rounded-full border border-line px-3 py-1 hover:border-black/30">{m.channel} ↗</a>{:else}<span class="text-muted">{L.noMarketing}</span>{/each}
						</div>
						<!-- the ads it runs now: Meta's Ad Library, searched by the app's name -->
						<a href={adsUrl} target="_blank" rel="noopener noreferrer" class="flex items-center gap-3 self-start rounded-2xl bg-[#efe9fd] px-4 py-3 text-sm hover:bg-[#e6ddfc]">
							<span class="text-[#6a43d6]"><Icon name="megaphone" size={16} /></span>
							<span class="flex flex-col"><span class="font-medium text-[#4b2fa8]">{ADS.label} ↗</span><span class="text-xs text-ink-2">{ADS.text}</span></span>
						</a>
					</section>
				{/if}

				<!-- brand identity -->
				{#if bd?.brand}
					{@const b = bd.brand}
					<section id="brand" class="card grid scroll-mt-20 gap-6 p-6 sm:p-8 md:grid-cols-[1.2fr_1fr]" use:reveal>
						<div class="flex flex-col gap-4">
							{@render head('brand', L.brand)}
							{#if b.headline}<div><p class="text-xs text-muted">{L.headline}</p><p class="mt-1 text-2xl leading-snug font-medium tracking-tight" style={b.fonts[0] ? `font-family:'${b.fonts[0]}',inherit` : ''}>“{b.headline}”</p></div>{/if}
							{#if b.cta}<div><p class="text-xs text-muted">{L.cta}</p><span class="mt-1.5 inline-block rounded-full px-4 py-2 text-sm font-medium text-white" style="background:{b.colors[0] ?? '#111'}">{b.cta}</span></div>{/if}
							<div class="flex flex-wrap gap-6">
								{#if b.colors.length}<div><p class="text-xs text-muted">{L.colors}</p><div class="mt-1.5 flex gap-1.5">{#each b.colors as c}<span class="flex flex-col items-center gap-1"><span class="size-9 rounded-xl border border-line" style="background:{c}"></span><span class="text-[10px] text-muted">{c}</span></span>{/each}</div></div>{/if}
								{#if b.fonts.length}<div><p class="text-xs text-muted">{L.fonts}</p><p class="mt-1.5 text-sm">{b.fonts.join(' · ')}</p></div>{/if}
							</div>
						</div>
						{#if b.image}<img src={b.image} alt="" class="w-full self-center rounded-2xl border border-line" loading="lazy" />{/if}
					</section>
				{/if}

				<!-- product: screens + stack -->
				{#if bd}
					<section id="product" class="card flex scroll-mt-20 flex-col gap-5 p-6 sm:p-8" use:reveal>
						{@render head('product', L.product)}
						{#if bd.screens.length}<div class="-mx-6 flex gap-3 overflow-x-auto px-6 pb-2 sm:-mx-8 sm:px-8">{#each bd.screens as s}<img src={s} alt="" class="h-[420px] w-auto shrink-0 rounded-2xl border border-line" loading="lazy" />{/each}</div>{/if}
						<div class="border-t border-line pt-4">
							<p class="mb-2.5 text-sm font-medium">{L.tools}</p>
							{#if toolKinds.length}
								<div class="flex flex-col gap-2">{#each toolKinds as g}<div class="flex flex-wrap items-center gap-2"><span class="w-24 text-xs text-muted">{g.kind}</span>{#each g.items as x}<span class="rounded-lg bg-tile px-2.5 py-1 text-sm">{x.name}</span>{/each}</div>{/each}</div>
							{:else}<p class="text-sm text-muted">{L.noTools}</p>{/if}
						</div>
					</section>
				{/if}

				<!-- the walkthrough (breakdowns): the app screen by screen, like the App Breakdown show -->
				{#if data.walkthrough?.moments.length}
					{@const W = data.walkthrough}
					<section id="walk" class="card flex scroll-mt-20 flex-col gap-6 p-6 sm:p-8" use:reveal>
						{@render head('walk', WK.title, WK.sub)}
						{#if W.intro}<p class="max-w-3xl text-[17px] leading-relaxed">{W.intro}</p>{/if}
						<ol class="flex flex-col gap-4">
							{#each W.moments as m, k}
								<li class="grid gap-4 rounded-2xl bg-[#fafaf8] p-4 sm:grid-cols-[160px_1fr] sm:p-5">
									<img src={W.screens[m.i]} alt="" class="h-[300px] w-auto justify-self-center rounded-2xl border border-line sm:h-[280px]" loading="lazy" />
									<div class="flex flex-col gap-2.5 sm:py-2">
										<p class="flex items-center gap-2 text-xs font-semibold text-muted"><span class="grid size-6 place-items-center rounded-full bg-white text-ink">{k + 1}</span><span class="rounded-full px-2.5 py-0.5 {m.verdict === 'copy' ? 'bg-good-bg text-good' : 'bg-bad-bg text-bad'}">{m.verdict === 'copy' ? WK.copy : WK.avoid}</span></p>
										<h3 class="text-xl leading-snug font-semibold tracking-tight">{m.title}</h3>
										<p class="max-w-2xl text-[15px] leading-relaxed text-ink-2">{m.text}</p>
									</div>
								</li>
							{/each}
						</ol>
						<p class="text-xs text-muted">{WK.note}</p>
					</section>
				{:else if data.walking}
					<div class="rounded-2xl bg-white px-5 py-4"><Loading lines={2} text={WK.making} /></div>
				{/if}

				<!-- users: what they love and what they hate, each with its real reviews (the first one open) -->
				{#if data.loves.length || data.asks.length}
					<section id="users" class="card flex scroll-mt-20 flex-col gap-5 p-6 sm:p-8" use:reveal>
						{@render head('users', L.usersT)}
						<div class="grid gap-6 md:grid-cols-2">
							<div class="flex flex-col gap-2">
								<p class="text-sm font-semibold text-good">♥ {L.loves}</p>
								{#each data.loves as x, i}
									<details class="group rounded-2xl bg-[#f1faf4] px-4 py-3" open={i === 0}>
										<summary class="flex cursor-pointer list-none items-center gap-3 text-[15px]"><span class="flex-1 font-medium text-[#1e6b3a]">{x.label}</span><span class="text-sm text-[#1e6b3a]/70">{x.n}</span><span class="text-[#1e6b3a]/60 transition group-open:rotate-180">▾</span></summary>
										<div class="mt-3 flex flex-col gap-2">{#each data.quotes[x.id] ?? [] as q}{@render quote(q)}{/each}</div>
									</details>
								{/each}
							</div>
							<div class="flex flex-col gap-2">
								<p class="text-sm font-semibold text-bad">✕ {L.asks}</p>
								{#each data.asks as x, i}
									<details class="group rounded-2xl bg-[#fdf1f1] px-4 py-3" open={i === 0}>
										<summary class="flex cursor-pointer list-none flex-col gap-2">
											<span class="flex items-center gap-3 text-[15px]"><span class="flex-1 font-medium text-[#a12c2c]">{x.label}</span><span class="text-sm text-[#a12c2c]/70">{x.n}</span><span class="text-[#a12c2c]/60 transition group-open:rotate-180">▾</span></span>
											<span class="block h-1.5 overflow-hidden rounded-full bg-white"><span class="block h-full rounded-full bg-[#e5484d]" style="width:{(x.n / maxAsk) * 100}%"></span></span>
										</summary>
										<div class="mt-3 flex flex-col gap-2">{#each data.quotes[x.id] ?? [] as q}{@render quote(q)}{/each}</div>
									</details>
								{/each}
							</div>
						</div>
					</section>
				{/if}

				<!-- the 4 apps side by side -->
				{#if data.money}
					<section id="market" class="card scroll-mt-20 overflow-x-auto p-6 sm:p-8" use:reveal>
						<div class="mb-5">{@render head('market', L.market)}</div>
						<table class="w-full min-w-[640px] text-sm">
							<thead>
								<tr>
									<th class="w-36"></th>
									{#each data.money.apps as x, i}
										<th class="px-2 pb-3 text-left align-bottom font-normal">
											<svelte:element this={x.page && i > 0 ? 'a' : 'span'} href={x.page && i > 0 ? `${data.inApp ? '/app' : ''}/p/${x.slug}` : undefined} class="flex items-center gap-2 {i === 0 ? 'font-semibold' : x.page ? 'hover:underline' : ''}">{#if x.icon}<img src={x.icon} alt="" class="size-8 rounded-lg border border-line" />{/if}<span class="line-clamp-2">{x.name}</span></svelte:element>
										</th>
									{/each}
								</tr>
							</thead>
							<tbody class="[&_td]:border-t [&_td]:border-line [&_td]:px-2 [&_td]:py-2.5 [&_td]:align-top">
								<tr><td class="text-muted">{L.rows.installs}</td>{#each data.money.apps as x}<td>{x.installs ?? (x.ratings ? `${big(x.ratings)} ★` : L.soon)}</td>{/each}</tr>
								<tr><td class="text-muted">{L.rows.rating}</td>{#each data.money.apps as x}<td>{x.rating ? `${x.rating.toFixed(1)}★` : '—'}</td>{/each}</tr>
								<tr><td class="text-muted">{L.rows.charges}</td>{#each data.money.apps as x}<td>{x.charges === 'paid' ? `${L.paid} · ${x.price}` : x.charges === 'iap' ? `${L.iap}${x.iap ? ` · ${x.iap}` : ''}` : x.charges === 'free' ? L.free : L.soon}</td>{/each}</tr>
								{#if data.money.apps.some((x) => x.revenue || x.estimate)}<tr><td class="text-muted">{L.revenue}</td>{#each data.money.apps as x}<td>{#if x.revenue}<b class="font-semibold">{figureOf(x.revenue, lang)?.figure ?? x.revenue}</b> <span class="text-[11px] text-good">✓</span>{:else if x.estimate}<b class="font-semibold">{formatRange(x.estimate, lang)}</b> <span class="block text-[11px] text-muted">{E.label}</span>{:else}—{/if}</td>{/each}</tr>{/if}
								{#if data.money.apps.some((x) => x.grossing)}<tr><td class="text-muted">{L.rows.grossing}</td>{#each data.money.apps as x}<td>{x.grossing ? `#${x.grossing.rank} · ${x.grossing.genre}` : '—'}</td>{/each}</tr>{/if}
								{#if data.money.apps.some((x) => x.channels.length)}<tr><td class="text-muted">{L.rows.channels}</td>{#each data.money.apps as x}<td class="text-xs">{x.channels.length ? x.channels.join(', ') : '—'}</td>{/each}</tr>{/if}
								<tr><td class="text-muted">{L.rows.ask}</td>{#each data.topAsk as x}<td class="text-xs">{x ? `${x.label} (${x.n})` : '—'}</td>{/each}</tr>
							</tbody>
						</table>
					</section>
				{/if}

				<!-- the gap: always written out (the shared complaint, or the opening when there is none) -->
				<section id="gap" class="flex scroll-mt-20 flex-col gap-5 rounded-[28px] bg-ink p-7 text-white sm:p-10" use:reveal>
					<p class="flex items-center gap-3 text-[15px] font-medium text-[#ffd76a]"><span class="grid size-9 place-items-center rounded-xl bg-[#ffd76a] text-black"><Icon name="search" size={17} /></span>{data.gapIdea ? L.gapKind[data.gapIdea.kind] : L.gap}</p>
					{#if data.gapIdea}
						{@const G = data.gapIdea}
						<h2 class="max-w-3xl text-[28px] leading-[1.15] font-medium tracking-tight sm:text-[36px]">{G.title}</h2>
						<p class="max-w-3xl text-[16px] leading-relaxed text-white/75">{G.why}</p>
						{#if G.how.length}<ol class="grid gap-3 md:grid-cols-3">{#each G.how as h, i}<li class="flex flex-col gap-2 rounded-2xl bg-white/[0.07] p-4"><span class="big text-xl text-[#ffd76a]">{i + 1}</span><span class="text-[15px] leading-relaxed text-white/85">{h}</span></li>{/each}</ol>{/if}
						<div class="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
							{#if G.who}<p class="text-sm text-white/60"><b class="font-medium text-white">{L.gapWho}:</b> {G.who}</p>{/if}
						</div>
					{:else}
						<Loading dark lines={3} text={L.gapFinding} />
					{/if}
					{#if data.gaps.length}
						<div class="flex flex-col gap-3 border-t border-white/10 pt-5">
							<p class="text-sm font-medium text-white/60">{L.shared}</p>
							{#each data.gaps as g}
								<div class="rounded-2xl bg-white/[0.06] p-4">
									<p class="font-medium">{g.label}</p>
									<div class="mt-3 flex flex-col gap-1.5">
										{#each data.apps as x, i}
											<div class="grid grid-cols-[22px_1fr_40px] items-center gap-2.5 text-xs text-white/60">
												{#if x.icon}<img src={x.icon} alt={x.name} title={x.name} class="size-5 rounded-md" />{:else}<span></span>{/if}
												<span class="h-1.5 overflow-hidden rounded-full bg-white/10"><span class="block h-full rounded-full bg-[#ffd76a]" style="width:{(g.counts[i] / maxGap) * 100}%"></span></span>
												<span class="text-right tabular-nums">{g.counts[i]}</span>
											</div>
										{/each}
									</div>
								</div>
							{/each}
						</div>
					{/if}
				</section>

				<!-- apply it to your app (general: what any founder can copy) -->
				<section id="apply" class="card flex scroll-mt-20 flex-col gap-5 p-6 sm:p-8" use:reveal>
					{@render head('apply', L.apply, L.applySub)}
					{#if R?.playbook?.length}
						<ol class="flex flex-col gap-3">{#each R.playbook as step, i}<li class="flex gap-3 text-[15px] leading-relaxed"><span class="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[#ffd76a] text-xs font-semibold text-black">{i + 1}</span><span>{step}</span></li>{/each}</ol>
					{/if}
					<div class="border-t border-line pt-5"><p class="text-sm font-medium">{L.prompts}</p><p class="mt-0.5 text-sm text-muted">{L.promptsSub}</p></div>
					<div class="grid gap-3 md:grid-cols-3">
						{#each prompts as p}
							<div class="flex flex-col gap-3 rounded-2xl bg-tile p-4">
								<p class="text-sm font-semibold">{p.title}</p>
								<p class="line-clamp-4 text-xs leading-relaxed whitespace-pre-line text-ink-2">{p.text}</p>
								<button class="btn btn-primary mt-auto justify-center" onclick={() => copy(p.id, p.text)}>{copied === p.id ? L.copied : L.copy}</button>
							</div>
						{/each}
					</div>
				</section>

			{/if}

			<!-- sources -->
			<section id="sources" class="flex scroll-mt-20 flex-col gap-2 px-1 text-xs text-muted">
				<p class="font-medium text-ink">{L.sources}</p>
				{#if R?.sources?.length}
					<ol class="flex list-decimal flex-col gap-1 pl-4">{#each R.sources as s}<li><a href={s.url} target="_blank" rel="noopener nofollow" class="hover:underline">{s.title}</a> · {host(s.url)}</li>{/each}</ol>
				{/if}
				<p>{L.storesSrc} · {L.updated} {data.updatedAt.slice(0, 10)}</p>
			</section>
		</div>
	</div>
</div>
