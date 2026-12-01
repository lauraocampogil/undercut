// Squarified treemap: places items with a value in a w×h box, as close to squares as possible (Bruls et al.).
export type Rect<T> = { item: T; x: number; y: number; w: number; h: number };

export function treemap<T>(items: T[], value: (t: T) => number, w: number, h: number): Rect<T>[] {
	const total = items.reduce((s, t) => s + Math.max(0, value(t)), 0);
	if (!total || w <= 0 || h <= 0) return [];
	const scale = (w * h) / total;
	const list = items.map((item) => ({ item, a: Math.max(0, value(item)) * scale })).filter((x) => x.a > 0).sort((p, q) => q.a - p.a);
	const out: Rect<T>[] = [];
	let box = { x: 0, y: 0, w, h };
	let row: typeof list = [];
	const worst = (r: typeof list, side: number) => {
		const s = r.reduce((t, x) => t + x.a, 0);
		const max = Math.max(...r.map((x) => x.a));
		const min = Math.min(...r.map((x) => x.a));
		return Math.max((side * side * max) / (s * s), (s * s) / (side * side * min));
	};
	const lay = (r: typeof list) => {
		const s = r.reduce((t, x) => t + x.a, 0);
		if (box.w >= box.h) {
			const cw = s / box.h;
			let y = box.y;
			for (const x of r) {
				const ch = x.a / cw;
				out.push({ item: x.item, x: box.x, y, w: cw, h: ch });
				y += ch;
			}
			box = { x: box.x + cw, y: box.y, w: box.w - cw, h: box.h };
		} else {
			const rh = s / box.w;
			let x0 = box.x;
			for (const x of r) {
				const cw = x.a / rh;
				out.push({ item: x.item, x: x0, y: box.y, w: cw, h: rh });
				x0 += cw;
			}
			box = { x: box.x, y: box.y + rh, w: box.w, h: box.h - rh };
		}
	};
	for (const x of list) {
		const side = Math.min(box.w, box.h);
		if (!row.length || worst([...row, x], side) <= worst(row, side)) row.push(x);
		else {
			lay(row);
			row = [x];
		}
	}
	if (row.length) lay(row);
	return out;
}
