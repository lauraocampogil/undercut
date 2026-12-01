// Waitlist survey texts (en / fr / es). Option values are stable English keys; only the labels are translated.
import type { Lang } from './site-i18n.ts';

type Opt = [key: string, label: string];
export type WaitDict = {
	title: string; titleOpen: string; openNote: string; sub: string; perks: string[]; steps: string[];
	email: string; name: string; next: string; back: string; send: string; sending: string; required: string;
	role: string; roles: Opt[]; building: string; buildingPh: string; stage: string; stages: Opt[]; type: string; types: Opt[];
	today: string; todays: Opt[]; todayOther: string; paid: string; paidPh: string; pain: string; painPh: string;
	jobs: string; jobsHint: string; jobList: Opt[]; sources: string; sourceList: Opt[]; feature: string; featurePh: string;
	pay: string; pays: Opt[]; price: string; pricePh: string; other: string; otherPh: string;
	doneTitle: string; progress: string; founder: string; regular: string; place: string; of: string; moveUp: string; copy: string; copied: string; friends: string; tryNow: string; privacy: string; beta: string;
};

const en: WaitDict = {
	title: 'Join the list for the next opening',
	titleOpen: 'The doors are open: get into Undercut',
	openNote: 'The doors are open: confirm your email and your access arrives by email right away. Invite friends to help them get in too.',
	sub: 'Undercut takes apart the apps that work: why they work, how they make money, what they do on social media, and the gap their bad reviews leave. Plus a marketing plan for your own app. It opens in rounds of 60 people: join the list and tell us what you build.',
	perks: ['Undercut opens in rounds of 60 people, €49/month', 'Your feature requests go first', 'Early access before everyone else'],
	steps: ['You', 'What you build', 'How you do it today', 'What you need'],
	email: 'Email', name: 'First name', next: 'Continue', back: 'Back', send: 'Join the waitlist', sending: 'Joining…', required: 'Required',
	role: 'What describes you best?',
	roles: [['indie', 'Solo / indie founder'], ['startup', 'Founder of a startup with a team'], ['pm', 'Product manager'], ['dev', 'Developer'], ['designer', 'Designer'], ['marketing', 'Marketer / growth'], ['agency', 'Agency or freelancer'], ['investor', 'Investor'], ['other', 'Other']],
	building: 'What are you building?', buildingPh: 'A link, or one line: “a budgeting app for students”',
	stage: 'Where is it today?',
	stages: [['idea', 'Just an idea'], ['building', 'Building it'], ['launched', 'Launched, no revenue yet'], ['revenue', 'Making revenue'], ['none', 'I’m not building anything']],
	type: 'What kind of product?',
	types: [['mobile', 'Mobile app'], ['saas', 'SaaS / web app'], ['website', 'Website or content'], ['ecommerce', 'E-commerce'], ['other', 'Other']],
	today: 'How do you find out what users dislike today?',
	todays: [['stores', 'I read App Store / Google Play reviews by hand'], ['reddit', 'Reddit, X or forums'], ['support', 'Support tickets and emails'], ['surveys', 'Surveys or interviews'], ['analytics', 'Analytics and session replays'], ['tool', 'A paid tool'], ['nothing', 'I don’t really do it']],
	todayOther: 'Anything else?',
	paid: 'Do you pay for a tool for this today? Which one, and how much?', paidPh: 'No / AppFollow, €… / …',
	pain: 'What is the hardest or most annoying part?', painPh: 'Too many reviews to read, hard to compare with competitors, no time…',
	jobs: 'What would you use Undercut for?', jobsHint: 'Pick up to 3',
	jobList: [['validate', 'Validate a new idea before building'], ['gaps', 'Find what competitors’ users hate, to do better'], ['roadmap', 'Decide what to fix or build next'], ['copy', 'Write marketing that speaks to the pain people feel'], ['show', 'Show users what I fixed (fix score, badge)'], ['research', 'Market or investment research'], ['monitor', 'Watch my own reviews over time']],
	sources: 'Which sources matter most to you?',
	sourceList: [['appstore', 'App Store'], ['googleplay', 'Google Play'], ['reddit', 'Reddit'], ['g2', 'G2 / Capterra'], ['trustpilot', 'Trustpilot'], ['hn', 'Hacker News'], ['github', 'GitHub issues'], ['x', 'X / Twitter'], ['producthunt', 'Product Hunt'], ['youtube', 'YouTube comments']],
	feature: 'If Undercut did one thing perfectly for you, what would it be?', featurePh: 'Weekly alert when a competitor gets bad reviews, export to Notion…',
	pay: 'Would you pay €49/month for Undercut?',
	pays: [['yes', 'Yes, today'], ['yes-if', 'Yes, if it did what I wrote above'], ['lower', 'Only at a lower price'], ['team', 'My company would pay'], ['no', 'No']],
	price: 'What price would feel fair to you?', pricePh: '€… / month',
	other: 'Anything else we should know?', otherPh: 'Optional',
	progress: '{n} of {max} answers. We open Undercut when we reach {max}.', founder: 'When the doors open, the next people in line get their access by email. Invite friends to move up.', regular: 'Undercut opens in rounds of 60 people at €49/month. When the doors open, the next people in line get their access by email.',
	doneTitle: 'You’re on the list', place: 'Your place', of: 'of', moveUp: 'Move up 5 places for every friend who joins with your link.', copy: 'Copy my link', copied: 'Copied', friends: 'friends joined with your link', tryNow: 'Try a free analysis now', privacy: 'We only use your email to tell you when you’re in. No spam, unsubscribe anytime.', beta: 'Open your email and click “Confirm my email” to keep your place. You get your access when the doors open.'
};

const fr: WaitDict = {
	title: 'Rejoignez la liste pour la prochaine ouverture',
	titleOpen: 'Les portes sont ouvertes : entrez dans Undercut',
	openNote: 'Les portes sont ouvertes : confirmez votre email et votre accès arrive tout de suite par email. Invitez des amis pour qu’ils entrent aussi.',
	sub: 'Undercut décortique les apps qui marchent : pourquoi elles marchent, comment elles gagnent de l’argent, ce qu’elles font sur les réseaux, et le trou que laissent leurs avis négatifs. Plus un plan marketing pour votre app. Il ouvre par vagues de 60 personnes : rejoignez la liste et dites-nous ce que vous construisez.',
	perks: ['Undercut ouvre par vagues de 60 personnes, 49 €/mois', 'Vos demandes passent en premier', 'Accès avant tout le monde'],
	steps: ['Vous', 'Votre produit', 'Aujourd’hui', 'Vos besoins'],
	email: 'Email', name: 'Prénom', next: 'Continuer', back: 'Retour', send: 'Rejoindre la liste', sending: 'Inscription…', required: 'Obligatoire',
	role: 'Qu’est-ce qui vous décrit le mieux ?',
	roles: [['indie', 'Fondateur solo / indie'], ['startup', 'Fondateur d’une startup avec une équipe'], ['pm', 'Product manager'], ['dev', 'Développeur'], ['designer', 'Designer'], ['marketing', 'Marketing / growth'], ['agency', 'Agence ou freelance'], ['investor', 'Investisseur'], ['other', 'Autre']],
	building: 'Que construisez-vous ?', buildingPh: 'Un lien, ou une ligne : « une app de budget pour étudiants »',
	stage: 'Où en êtes-vous ?',
	stages: [['idea', 'Juste une idée'], ['building', 'En construction'], ['launched', 'Lancé, pas encore de revenus'], ['revenue', 'Je fais du chiffre'], ['none', 'Je ne construis rien']],
	type: 'Quel type de produit ?',
	types: [['mobile', 'App mobile'], ['saas', 'SaaS / app web'], ['website', 'Site ou contenu'], ['ecommerce', 'E-commerce'], ['other', 'Autre']],
	today: 'Comment savez-vous aujourd’hui ce que vos utilisateurs n’aiment pas ?',
	todays: [['stores', 'Je lis les avis App Store / Google Play à la main'], ['reddit', 'Reddit, X ou forums'], ['support', 'Tickets et emails du support'], ['surveys', 'Sondages ou entretiens'], ['analytics', 'Analytics et replays de sessions'], ['tool', 'Un outil payant'], ['nothing', 'Je ne le fais pas vraiment']],
	todayOther: 'Autre chose ?',
	paid: 'Payez-vous un outil pour ça ? Lequel, et combien ?', paidPh: 'Non / AppFollow, … € / …',
	pain: 'Quelle est la partie la plus difficile ou pénible ?', painPh: 'Trop d’avis à lire, difficile de comparer avec les concurrents, pas le temps…',
	jobs: 'Pour quoi utiliseriez-vous Undercut ?', jobsHint: 'Jusqu’à 3 choix',
	jobList: [['validate', 'Valider une idée avant de la construire'], ['gaps', 'Voir ce que les utilisateurs des concurrents détestent'], ['roadmap', 'Décider quoi corriger ou construire ensuite'], ['copy', 'Écrire un marketing qui parle des problèmes que les gens vivent'], ['show', 'Montrer ce que j’ai corrigé (score, badge)'], ['research', 'Étude de marché ou d’investissement'], ['monitor', 'Suivre mes propres avis dans le temps']],
	sources: 'Quelles sources comptent le plus pour vous ?',
	sourceList: [['appstore', 'App Store'], ['googleplay', 'Google Play'], ['reddit', 'Reddit'], ['g2', 'G2 / Capterra'], ['trustpilot', 'Trustpilot'], ['hn', 'Hacker News'], ['github', 'Issues GitHub'], ['x', 'X / Twitter'], ['producthunt', 'Product Hunt'], ['youtube', 'Commentaires YouTube']],
	feature: 'Si Undercut faisait une seule chose parfaitement pour vous, ce serait quoi ?', featurePh: 'Alerte hebdo quand un concurrent reçoit de mauvais avis, export Notion…',
	pay: 'Paieriez-vous 49 €/mois pour Undercut ?',
	pays: [['yes', 'Oui, dès aujourd’hui'], ['yes-if', 'Oui, si elle faisait ce que j’ai écrit'], ['lower', 'Seulement à un prix plus bas'], ['team', 'Mon entreprise paierait'], ['no', 'Non']],
	price: 'Quel prix vous semblerait juste ?', pricePh: '… € / mois',
	other: 'Autre chose à nous dire ?', otherPh: 'Facultatif',
	progress: '{n} réponses sur {max}. On ouvre Undercut à {max}.', founder: 'À l’ouverture des portes, les suivants dans la file reçoivent leur accès par email. Invitez des amis pour monter.', regular: 'Undercut ouvre par vagues de 60 personnes à 49 €/mois. À l’ouverture des portes, les suivants dans la file reçoivent leur accès par email.',
	doneTitle: 'Vous êtes sur la liste', place: 'Votre place', of: 'sur', moveUp: 'Gagnez 5 places pour chaque ami qui s’inscrit avec votre lien.', copy: 'Copier mon lien', copied: 'Copié', friends: 'amis inscrits avec votre lien', tryNow: 'Essayer une analyse gratuite', privacy: 'Votre email sert uniquement à vous prévenir de votre accès. Pas de spam, désinscription à tout moment.', beta: 'Ouvrez votre email et cliquez sur « Confirmer mon email » pour garder votre place. Vous recevez votre accès à l’ouverture des portes.'
};

const es: WaitDict = {
	title: 'Únete a la lista para la próxima apertura',
	titleOpen: 'Las puertas están abiertas: entra en Undercut',
	openNote: 'Las puertas están abiertas: confirma tu email y tu acceso te llega por email enseguida. Invita a amigos para que entren también.',
	sub: 'Undercut desmonta las apps que funcionan: por qué funcionan, cómo ganan dinero, qué hacen en redes y el hueco que dejan sus malas reseñas. Y te da un plan de marketing para tu propia app. Abre por tandas de 60 personas: únete a la lista y cuéntanos qué construyes.',
	perks: ['Undercut abre por tandas de 60 personas, 49 €/mes', 'Tus peticiones van primero', 'Acceso antes que nadie'],
	steps: ['Tú', 'Tu producto', 'Hoy en día', 'Lo que necesitas'],
	email: 'Email', name: 'Nombre', next: 'Continuar', back: 'Atrás', send: 'Unirme a la lista', sending: 'Uniéndote…', required: 'Obligatorio',
	role: '¿Qué te describe mejor?',
	roles: [['indie', 'Founder solo / indie'], ['startup', 'Founder de una startup con equipo'], ['pm', 'Product manager'], ['dev', 'Desarrollador/a'], ['designer', 'Diseñador/a'], ['marketing', 'Marketing / growth'], ['agency', 'Agencia o freelance'], ['investor', 'Inversor/a'], ['other', 'Otro']],
	building: '¿Qué estás construyendo?', buildingPh: 'Un enlace, o una línea: «una app de presupuesto para estudiantes»',
	stage: '¿En qué punto está?',
	stages: [['idea', 'Solo una idea'], ['building', 'Construyéndolo'], ['launched', 'Lanzado, sin ingresos aún'], ['revenue', 'Generando ingresos'], ['none', 'No estoy construyendo nada']],
	type: '¿Qué tipo de producto?',
	types: [['mobile', 'App móvil'], ['saas', 'SaaS / app web'], ['website', 'Web o contenido'], ['ecommerce', 'E-commerce'], ['other', 'Otro']],
	today: '¿Cómo descubres hoy lo que no les gusta a tus usuarios?',
	todays: [['stores', 'Leo a mano las reseñas de App Store / Google Play'], ['reddit', 'Reddit, X o foros'], ['support', 'Tickets y emails de soporte'], ['surveys', 'Encuestas o entrevistas'], ['analytics', 'Analytics y grabaciones de sesiones'], ['tool', 'Una herramienta de pago'], ['nothing', 'La verdad, no lo hago']],
	todayOther: '¿Algo más?',
	paid: '¿Pagas hoy alguna herramienta para esto? ¿Cuál y cuánto?', paidPh: 'No / AppFollow, … € / …',
	pain: '¿Qué es lo más difícil o pesado?', painPh: 'Demasiadas reseñas, difícil comparar con la competencia, no tengo tiempo…',
	jobs: '¿Para qué usarías Undercut?', jobsHint: 'Elige hasta 3',
	jobList: [['validate', 'Validar una idea antes de construirla'], ['gaps', 'Ver lo que odian los usuarios de la competencia'], ['roadmap', 'Decidir qué arreglar o construir después'], ['copy', 'Escribir marketing que hable de los problemas que vive la gente'], ['show', 'Mostrar lo que arreglé (fix score, badge)'], ['research', 'Estudio de mercado o de inversión'], ['monitor', 'Seguir mis propias reseñas en el tiempo']],
	sources: '¿Qué fuentes te importan más?',
	sourceList: [['appstore', 'App Store'], ['googleplay', 'Google Play'], ['reddit', 'Reddit'], ['g2', 'G2 / Capterra'], ['trustpilot', 'Trustpilot'], ['hn', 'Hacker News'], ['github', 'Issues de GitHub'], ['x', 'X / Twitter'], ['producthunt', 'Product Hunt'], ['youtube', 'Comentarios de YouTube']],
	feature: 'Si Undercut hiciera una sola cosa perfecta para ti, ¿cuál sería?', featurePh: 'Alerta semanal cuando un competidor recibe malas reseñas, exportar a Notion…',
	pay: '¿Pagarías 49 € al mes por Undercut?',
	pays: [['yes', 'Sí, hoy mismo'], ['yes-if', 'Sí, si hiciera lo que escribí'], ['lower', 'Solo a un precio más bajo'], ['team', 'Lo pagaría mi empresa'], ['no', 'No']],
	price: '¿Qué precio te parecería justo?', pricePh: '… € / mes',
	other: '¿Algo más que debamos saber?', otherPh: 'Opcional',
	progress: '{n} de {max} respuestas. Abrimos Undercut al llegar a {max}.', founder: 'Cuando abramos las puertas, las siguientes personas de la lista reciben su acceso por email. Invita a amigos para subir.', regular: 'Undercut abre por tandas de 60 personas a 49 €/mes. Cuando abramos las puertas, las siguientes personas de la lista reciben su acceso por email.',
	doneTitle: 'Estás en la lista', place: 'Tu puesto', of: 'de', moveUp: 'Sube 5 puestos por cada amigo que se apunte con tu enlace.', copy: 'Copiar mi enlace', copied: 'Copiado', friends: 'amigos se apuntaron con tu enlace', tryNow: 'Probar un análisis gratis', privacy: 'Solo usamos tu email para avisarte cuando tengas acceso. Sin spam, te das de baja cuando quieras.', beta: 'Abre tu email y pulsa «Confirmar mi email» para guardar tu plaza. Recibes tu acceso cuando abramos las puertas.'
};

export const WAIT: Record<Lang, WaitDict> = { en, fr, es };
