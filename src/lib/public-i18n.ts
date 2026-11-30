// Copy of the public site (landing, product pages, add your product), in the 3 languages of the site.
import type { Lang } from './site-i18n.ts';

const en = {
	meta: { title: 'Undercut · Why the apps that work, work', desc: 'A new app breakdown every 3 days (how it makes money, what it does on social media), an idea a day from real bad reviews, and a marketing plan for your app.' },
	hero: {
		pill: 'Free case study for your app',
		h1a: 'Why the apps that work, work.',
		h1b: 'And the gap their bad reviews leave.',
		sub: 'Every 3 days, the breakdown of one app: how it makes money and what it does on social media. Every day, an idea taken from real bad reviews.',
		add: 'See today’s idea',
		launch: 'Launch your app, free',
		see: 'See the case studies',
		watch: 'Explore a market',
		stats: (n: number, r: string) => `${n} products ranked · ${r} reviews read`
	},
	tabs: { loved: 'Most loved', complained: 'Case studies', complainedHint: 'from small apps to big ones' },
	idea: { title: 'Today’s idea', all: 'Every past idea' },
	market: { title: 'Explore the market', sub: 'How they charge, how many downloads they have, and in each case study: how they make money, how they grew and the gap they leave.' },
	cols: { product: 'Product', happy: 'Downloads', week: 'This week', ask: 'How it charges' },
	verified: 'Verified',
	verifiedTip: 'The team proved it runs this product',
	newWeek: 'Rankings move every Monday with the new reviews.',
	seeAll: (n: number) => `See the ${n} case studies`,
	how: {
		title: 'How it works',
		steps: [
			['Real complaints, one place', 'Thousands of reviews from people who already pay for an app, on the App Store, Google Play, Hacker News and GitHub.'],
			['What nobody solves', 'Undercut finds what users ask for in several apps of the same market at once: the gaps nobody fills yet.'],
			['An idea, with its proof', 'Each gap becomes a product idea: the problem, who pays, what to build first, and the reviews that prove it.']
		]
	},
	founders: {
		title: 'Put your product on Undercut',
		text: 'Free. If your users are happy, show it: a verified number nobody can fake, and a badge for your website with a link back.',
		badge: 'Your badge · example',
		cta: 'Add your product free'
	},
	pricing: {
		title: 'One plan',
		text: 'Undercut opens in rounds of 60 people. Join the list: when the doors open, the next people in line get their place.',
		perks: ['A new app breakdown every 3 days: why it works, how it makes money, what it does on social media', 'The idea of the day from real bad reviews, and any niche you want to explore', 'A marketing plan for your own app, from what works for similar apps', 'Launch your app on Undercut and get its case study', 'Cancel any time'],
		cta: 'Join the list'
	},
	faq: {
		title: 'Questions',
		items: [
			['What is a breakdown?', 'One app taken apart, like the App Breakdown show but in writing and with sources: why it works, how it makes money, how it grew, what it does exactly on social media, its brand, and what its users hate in their bad reviews. A new one every 3 days. Then, in “Your app”, Undercut adapts it to your own app.'],
			['Where does the information come from?', 'From public sources (founder interviews, articles, the app’s blog and pricing page), the App Store, Google Play and real reviews. Every fact shows its source. Nothing is invented: when there is no public revenue, we say so.'],
			['Where do the ideas come from?', 'From real 1-2 star reviews of apps people already pay for: what users ask for in several apps of the same market, and nobody fixes.'],
			['How does access work?', 'Undercut opens in rounds of 60 people at €49/month. Join the list; when the doors open, the next people in line get their access by email. Invite friends with your link to move up.']
		]
	},
	product: {
		back: '← All products',
		happy: 'happy users',
		from: (_n: number) => 'from its recent App Store and Google Play reviews',
		rank: (r: number, t: number) => `#${r} of ${t}`,
		up: (n: number) => `▲ ${n} this week`,
		down: (n: number) => `▼ ${n} this week`,
		store: (r: number) => `${r.toFixed(1)}★ on the store`,
		yours: 'Is this your product?',
		yoursText: 'Verify it with an email on its domain',
		verifiedBy: 'Verified by its team',
		asks: 'What its users ask for most',
		vs: 'Compared with',
		locked: 'Every complaint, every review and the gaps in this market',
		unlock: 'Unlock',
		notRanked: 'Not ranked yet: too few reviews.'
	},
	add: {
		title: 'Add your product',
		sub: 'Free. Only the people who run a product can add it.',
		step1: 'Paste your app’s App Store or Google Play link, or your website',
		find: 'Find it',
		found: 'We found',
		domain: 'Official domain, read from its store page',
		noDomain: 'This app has no website on its store page, so nobody can prove they run it. Add your website to your App Store or Google Play page, then try again.',
		step2: 'Prove you run it',
		byEmail: 'With an email on this domain',
		emailPh: (d: string) => `you@${d}`,
		send: 'Send the code',
		codeSent: (e: string) => `We sent a 6-digit code to ${e}.`,
		code: 'Code',
		confirm: 'Verify',
		byTag: 'Or with a tag on your website',
		tagText: 'Paste this in the <head> of your homepage, then check:',
		check: 'Check my website',
		done: 'Verified. Your product shows the Verified badge.',
		badgeTitle: 'Your badge',
		badgeText: 'Paste it on your website. It links to your page on Undercut.',
		copy: 'Copy',
		copied: 'Copied',
		open: 'Open my page',
		mine: 'Your verified products',
		err: {
			notFound: 'We couldn’t find this product. Try its App Store or Google Play link.',
			free: 'Use an email on the product’s domain, not a personal mailbox.',
			domain: (d: string) => `The email must be on ${d}.`,
			code: 'Wrong or expired code.',
			tag: 'We couldn’t find the tag on the website yet. It can take a few minutes after you publish.',
			taken: 'This product is already verified by another account.',
			analysing: 'We are reading this product’s reviews: try again in a minute.'
		} as Record<string, string | ((d: string) => string)>
	}
};

export type PublicDict = typeof en;

const fr: PublicDict = {
	meta: { title: 'Undercut · Pourquoi les apps qui marchent, marchent', desc: 'Un nouveau breakdown d’app tous les 3 jours (comment elle gagne de l’argent, ce qu’elle fait sur les réseaux), une idée par jour tirée de vrais avis négatifs, et un plan marketing pour votre app.' },
	hero: {
		pill: 'Une étude de cas gratuite pour votre app',
		h1a: 'Pourquoi les apps qui marchent, marchent.',
		h1b: 'Et le trou que laissent leurs avis négatifs.',
		sub: 'Tous les 3 jours, le breakdown d’une app : comment elle gagne de l’argent, et ce qu’elle fait sur les réseaux. Chaque jour, une idée tirée de vrais avis négatifs.',
		add: 'Voir l’idée du jour',
		launch: 'Lancer votre app, gratuit',
		see: 'Voir les études de cas',
		watch: 'Explorer un marché',
		stats: (n, r) => `${n} produits classés · ${r} avis lus`
	},
	tabs: { loved: 'Les plus aimés', complained: 'Études de cas', complainedHint: 'des petites apps aux grandes' },
	idea: { title: 'L’idée du jour', all: 'Toutes les idées précédentes' },
	market: { title: 'Explorez le marché', sub: 'Comment elles font payer, leurs téléchargements, et dans chaque étude : comment elles gagnent de l’argent, comment elles ont grandi et le trou qu’elles laissent.' },
	cols: { product: 'Produit', happy: 'Téléchargements', week: 'Cette semaine', ask: 'Comment elle fait payer' },
	verified: 'Vérifié',
	verifiedTip: 'L’équipe a prouvé qu’elle gère ce produit',
	newWeek: 'Le classement bouge chaque lundi avec les nouveaux avis.',
	seeAll: (n) => `Voir les ${n} études de cas`,
	how: {
		title: 'Comment ça marche',
		steps: [
			['De vraies plaintes, au même endroit', 'Des milliers d’avis de gens qui paient déjà une app, sur l’App Store, Google Play, Hacker News et GitHub.'],
			['Ce que personne ne résout', 'Undercut trouve ce que les utilisateurs demandent dans plusieurs apps d’un même marché : les trous que personne ne comble.'],
			['Une idée, avec sa preuve', 'Chaque trou devient une idée de produit : le problème, qui paie, quoi construire d’abord, et les avis qui le prouvent.']
		]
	},
	founders: { title: 'Mettez votre produit sur Undercut', text: 'Gratuit. Si vos utilisateurs sont satisfaits, montrez-le : un chiffre vérifié impossible à truquer, et un badge pour votre site avec un lien.', badge: 'Votre badge · exemple', cta: 'Ajouter votre produit' },
	pricing: { title: 'Une seule offre', text: 'Undercut ouvre par vagues de 60 personnes. Rejoignez la liste : à l’ouverture des portes, les suivants dans la file obtiennent leur place.', perks: ['Un nouveau breakdown d’app tous les 3 jours : pourquoi elle marche, comment elle gagne de l’argent, ce qu’elle fait sur les réseaux', 'L’idée du jour tirée de vrais avis négatifs, et toutes les niches que vous voulez explorer', 'Un plan marketing pour votre app, basé sur ce qui marche pour les apps similaires', 'Lancez votre app sur Undercut et obtenez son étude de cas', 'Résiliable à tout moment'], cta: 'Rejoindre la liste' },
	faq: {
		title: 'Questions',
		items: [
			['C’est quoi un breakdown ?', 'Une app décortiquée, comme l’émission App Breakdown mais à l’écrit et avec les sources : pourquoi elle marche, comment elle gagne de l’argent, comment elle a grandi, ce qu’elle fait exactement sur les réseaux, sa marque, et ce que ses utilisateurs détestent dans leurs avis négatifs. Un nouveau tous les 3 jours. Ensuite, dans « Votre app », Undercut l’adapte à votre app.'],
			['D’où viennent les informations ?', 'De sources publiques (interviews de fondateurs, articles, le blog et la page de prix de l’app), de l’App Store, de Google Play et de vrais avis. Chaque fait affiche sa source. Rien n’est inventé : quand il n’y a pas de revenu public, on le dit.'],
			['D’où viennent les idées ?', 'De vrais avis à 1-2 étoiles d’apps que les gens paient déjà : ce que les utilisateurs demandent dans plusieurs apps d’un même marché, sans que personne ne le règle.'],
			['Comment marche l’accès ?', 'Undercut ouvre par vagues de 60 personnes à 49 €/mois. Rejoignez la liste ; à l’ouverture, les suivants dans la file reçoivent leur accès par email. Invitez des amis avec votre lien pour monter.']
		]
	},
	product: { back: '← Tous les produits', happy: 'utilisateurs satisfaits', from: () => 'd’après ses avis récents App Store et Google Play', rank: (r, t) => `n° ${r} sur ${t}`, up: (n) => `▲ ${n} cette semaine`, down: (n) => `▼ ${n} cette semaine`, store: (r) => `${r.toFixed(1)}★ sur le store`, yours: 'C’est votre produit ?', yoursText: 'Vérifiez-le avec un email sur son domaine', verifiedBy: 'Vérifié par son équipe', asks: 'Ce que ses utilisateurs demandent le plus', vs: 'Comparé à', locked: 'Toutes les plaintes, tous les avis et les trous de ce marché', unlock: 'Débloquer', notRanked: 'Pas encore classé : trop peu d’avis.' },
	add: {
		title: 'Ajouter votre produit',
		sub: 'Gratuit. Seules les personnes qui gèrent un produit peuvent l’ajouter.',
		step1: 'Collez le lien App Store ou Google Play de votre app, ou votre site',
		find: 'Chercher',
		found: 'Nous avons trouvé',
		domain: 'Domaine officiel, lu sur sa page du store',
		noDomain: 'Cette app n’a pas de site sur sa page du store, donc personne ne peut prouver qu’il la gère. Ajoutez votre site à votre page App Store ou Google Play, puis réessayez.',
		step2: 'Prouvez que vous le gérez',
		byEmail: 'Avec un email sur ce domaine',
		emailPh: (d) => `vous@${d}`,
		send: 'Envoyer le code',
		codeSent: (e) => `Nous avons envoyé un code à 6 chiffres à ${e}.`,
		code: 'Code',
		confirm: 'Vérifier',
		byTag: 'Ou avec une balise sur votre site',
		tagText: 'Collez ceci dans le <head> de votre page d’accueil, puis vérifiez :',
		check: 'Vérifier mon site',
		done: 'Vérifié. Votre produit affiche le badge Vérifié.',
		badgeTitle: 'Votre badge',
		badgeText: 'Collez-le sur votre site. Il renvoie vers votre page Undercut.',
		copy: 'Copier',
		copied: 'Copié',
		open: 'Ouvrir ma page',
		mine: 'Vos produits vérifiés',
		err: { notFound: 'Produit introuvable. Essayez son lien App Store ou Google Play.', free: 'Utilisez un email sur le domaine du produit, pas une boîte personnelle.', domain: (d: string) => `L’email doit être sur ${d}.`, code: 'Code incorrect ou expiré.', tag: 'Balise introuvable sur le site pour l’instant. Cela peut prendre quelques minutes après publication.', taken: 'Ce produit est déjà vérifié par un autre compte.', analysing: 'Nous lisons les avis de ce produit : réessayez dans une minute.' }
	}
};

const es: PublicDict = {
	meta: { title: 'Undercut · Por qué funcionan las apps que funcionan', desc: 'Un breakdown de una app nueva cada 3 días (cómo gana dinero, qué hace en redes), una idea al día sacada de malas reseñas reales y un plan de marketing para tu app.' },
	hero: {
		pill: 'Case study gratis para tu app',
		h1a: 'Por qué funcionan las apps que funcionan.',
		h1b: 'Y el hueco que dejan sus malas reseñas.',
		sub: 'Cada 3 días, el breakdown de una app: cómo gana dinero y qué hace en redes. Cada día, una idea sacada de malas reseñas reales.',
		add: 'Ver la idea de hoy',
		launch: 'Lanza tu app gratis',
		see: 'Ver los case studies',
		watch: 'Explorar un mercado',
		stats: (n, r) => `${n} productos en el ranking · ${r} reseñas leídas`
	},
	tabs: { loved: 'Los más queridos', complained: 'Case studies', complainedHint: 'de apps pequeñas a las grandes' },
	idea: { title: 'La idea de hoy', all: 'Todas las ideas anteriores' },
	market: { title: 'Explora el mercado', sub: 'Cómo cobran y cuánto descargan. En cada case study: cómo ganan dinero, cómo crecieron y el hueco que dejan.' },
	cols: { product: 'Producto', happy: 'Descargas', week: 'Esta semana', ask: 'Cómo cobra' },
	verified: 'Verificado',
	verifiedTip: 'Su equipo demostró que lo lleva',
	newWeek: 'El ranking se mueve cada lunes con las reseñas nuevas.',
	seeAll: (n) => `Ver los ${n} case studies`,
	how: {
		title: 'Cómo funciona',
		steps: [
			['Quejas reales, en un solo sitio', 'Miles de reseñas de gente que ya paga por una app, en el App Store, Google Play, Hacker News y GitHub.'],
			['Lo que nadie resuelve', 'Undercut encuentra lo que piden los usuarios en varias apps del mismo mercado a la vez: los huecos que nadie llena todavía.'],
			['Una idea, con su prueba', 'Cada hueco se convierte en una idea de producto: el problema, quién paga, qué construir primero y las reseñas que lo demuestran.']
		]
	},
	founders: { title: 'Pon tu producto en Undercut', text: 'Gratis. Si tus usuarios están contentos, demuéstralo: una cifra verificada que nadie puede inventar, y una insignia para tu web con enlace.', badge: 'Tu insignia · ejemplo', cta: 'Añade tu producto gratis' },
	pricing: { title: 'Un solo plan', text: 'Undercut abre por tandas de 60 personas. Únete a la lista: cuando abramos las puertas, las siguientes personas de la lista consiguen su plaza.', perks: ['Un breakdown de una app nueva cada 3 días: por qué funciona, cómo gana dinero y qué hace en redes', 'La idea del día sacada de malas reseñas reales y cualquier nicho que quieras explorar', 'Un plan de marketing para tu app, basado en lo que funciona a las apps parecidas', 'Lanza tu app en Undercut y consigue su case study', 'Cancela cuando quieras'], cta: 'Unirme a la lista' },
	faq: {
		title: 'Preguntas',
		items: [
			['¿Qué es un breakdown?', 'Una app desmontada, como el programa App Breakdown pero por escrito y con fuentes: por qué funciona, cómo gana dinero, cómo creció, qué hace exactamente en redes, su marca, y lo que odian sus usuarios en sus malas reseñas. Uno nuevo cada 3 días. Después, en «Tu app», Undercut lo adapta a tu propia app.'],
			['¿De dónde sale la información?', 'De fuentes públicas (entrevistas a founders, artículos, el blog y la página de precios de la app), del App Store, Google Play y reseñas reales. Cada dato lleva su fuente. No inventamos nada: si no hay ingresos públicos, lo decimos.'],
			['¿De dónde salen las ideas?', 'De reseñas reales de 1-2 estrellas de apps por las que la gente ya paga: lo que piden los usuarios en varias apps del mismo mercado y nadie arregla.'],
			['¿Cómo funciona el acceso?', 'Undercut abre por tandas de 60 personas a 49 €/mes. Únete a la lista; cuando abramos las puertas, las siguientes personas de la lista reciben su acceso por email. Invita a amigos con tu enlace para subir.']
		]
	},
	product: { back: '← Todos los productos', happy: 'usuarios contentos', from: () => 'según sus reseñas recientes del App Store y Google Play', rank: (r, t) => `#${r} de ${t}`, up: (n) => `▲ ${n} esta semana`, down: (n) => `▼ ${n} esta semana`, store: (r) => `${r.toFixed(1)}★ en la tienda`, yours: '¿Es tu producto?', yoursText: 'Verifícalo con un email de su dominio', verifiedBy: 'Verificado por su equipo', asks: 'Lo que más piden sus usuarios', vs: 'Comparado con', locked: 'Todas las quejas, todas las reseñas y los huecos de este mercado', unlock: 'Desbloquear', notRanked: 'Aún no está en el ranking: pocas reseñas.' },
	add: {
		title: 'Añade tu producto',
		sub: 'Gratis. Solo quien lleva un producto puede añadirlo.',
		step1: 'Pega el link de tu app en el App Store o Google Play, o tu web',
		find: 'Buscar',
		found: 'Hemos encontrado',
		domain: 'Dominio oficial, leído en su ficha de la tienda',
		noDomain: 'Esta app no tiene web en su ficha de la tienda, así que nadie puede demostrar que la lleva. Añade tu web a tu ficha del App Store o Google Play y vuelve a intentarlo.',
		step2: 'Demuestra que lo llevas tú',
		byEmail: 'Con un email de este dominio',
		emailPh: (d) => `tu@${d}`,
		send: 'Enviar el código',
		codeSent: (e) => `Hemos enviado un código de 6 cifras a ${e}.`,
		code: 'Código',
		confirm: 'Verificar',
		byTag: 'O con una etiqueta en tu web',
		tagText: 'Pega esto en el <head> de tu página de inicio y comprueba:',
		check: 'Comprobar mi web',
		done: 'Verificado. Tu producto ya enseña la insignia de Verificado.',
		badgeTitle: 'Tu insignia',
		badgeText: 'Pégala en tu web. Enlaza a tu página en Undercut.',
		copy: 'Copiar',
		copied: 'Copiado',
		open: 'Abrir mi página',
		mine: 'Tus productos verificados',
		err: { notFound: 'No encontramos este producto. Prueba con su link del App Store o Google Play.', free: 'Usa un email del dominio del producto, no uno personal.', domain: (d: string) => `El email tiene que ser de ${d}.`, code: 'Código incorrecto o caducado.', tag: 'Todavía no encontramos la etiqueta en la web. Puede tardar unos minutos después de publicarla.', taken: 'Este producto ya está verificado por otra cuenta.', analysing: 'Estamos leyendo las reseñas de este producto: vuelve a intentarlo en un minuto.' }
	}
};

export const PUB: Record<Lang, PublicDict> = { en, fr, es };
