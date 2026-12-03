// The blog's other languages: /fr/blog and /es/blog (English is /blog).
export const match = (p: string): p is 'fr' | 'es' => p === 'fr' || p === 'es';
