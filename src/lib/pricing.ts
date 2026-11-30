// Undercut prices and limits — change them here, they show on the pricing section and are enforced on analyses.
export const PRICE = {
	full: '€49/mo', // full database (change when the Stripe price is created)
	freeAnalyses: 3, // new analyses per day, free accounts
	paidAnalyses: 10, // new analyses per day, full database (each new one costs AI)
	founder: '€29/mo', // founding price for the first people on the waitlist
	freeSeats: 0, // no more free seats: the seats already given are kept (stored on each waitlist row)
	founderSeats: 0, // no more founding price for new people (kept for those who already have it)
	roundSeats: 60, // people let in at each opening (60 × €49 ≈ €2,940/month)
	openAt: 50 // waitlist answers needed before opening
};
