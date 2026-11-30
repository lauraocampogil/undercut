// One color per kind of section, shared by the case study, the idea and "start this idea", so every page reads the same way.
export const TONE = {
	problem: { fg: '#c43d3d', bg: '#fde8e8', bar: '#e5484d', icon: '!' },
	who: { fg: '#1e7a46', bg: '#e3f6ea', bar: '#30a46c', icon: '€' },
	money: { fg: '#1e7a46', bg: '#e3f6ea', bar: '#30a46c', icon: '€' },
	why: { fg: '#1a56db', bg: '#e6efff', bar: '#3e7bfa', icon: '↗' },
	build: { fg: '#b45f06', bg: '#fff0de', bar: '#f08c00', icon: '▢' },
	market: { fg: '#3f51b5', bg: '#e9ecff', bar: '#5b6ee1', icon: '⚖' },
	users: { fg: '#6a43d6', bg: '#efe9fd', bar: '#8e6cf0', icon: '📣' },
	quotes: { fg: '#c2185b', bg: '#fde8f1', bar: '#e93d82', icon: '“' },
	week: { fg: '#1a56db', bg: '#e6efff', bar: '#3e7bfa', icon: '▦' },
	apply: { fg: '#8a6100', bg: '#fff1c2', bar: '#e0b100', icon: '→' }
} as const;
export type Tone = keyof typeof TONE;
