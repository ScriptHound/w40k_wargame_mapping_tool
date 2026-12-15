import type { SymbolAsset } from './types';

const COLOR = '#e05b4b';
const INFANTRY = '<path d="M8 8l104 64M112 8L8 72"/>';
const ARMOUR = '<ellipse cx="60" cy="40" rx="29" ry="18"/>';
const RECON = '<path d="M8 72L112 8"/>';
const WHEELS = '<circle cx="42" cy="57" r="6"/><circle cx="78" cy="57" r="6"/>';
const ROTOR = '<path d="M27 31c12-13 25-13 33 0 8-13 21-13 33 0M60 31v25M48 56h24"/>';
const ANCHOR = '<path d="M60 20v39M47 29h26M38 47c0 18 44 18 44 0M38 47l-7 7M82 47l7 7"/><circle cx="60" cy="18" r="5"/>';

function symbolSvg(label: string, detail: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80"><g fill="none" stroke="${COLOR}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="104" height="64"/>${detail}</g><title>${label}</title></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const COMBAT_SYMBOLS = new Set(['mechanized-infantry', 'armoured-recon', 'armour', 'anti-tank']);
const FOOT_SYMBOLS = new Set(['infantry', 'airborne-infantry', 'air-assault', 'mountain-infantry', 'amphibious-infantry', 'recon', 'special-forces', 'marines']);
const AIR_SYMBOLS = new Set(['aviation', 'unmanned-aircraft']);

export function defaultMovementClassForSymbol(symbolId: string): string {
  if (COMBAT_SYMBOLS.has(symbolId)) return 'combat-vehicles';
  if (FOOT_SYMBOLS.has(symbolId)) return 'on-foot';
  if (AIR_SYMBOLS.has(symbolId)) return 'air-transport';
  return 'trucks';
}

function symbol(id: string, label: string, detail: string): SymbolAsset {
  return { id, label, dataUrl: symbolSvg(label, detail), defaultWidth: 76, builtIn: true };
}

export const DEFAULT_SYMBOLS: SymbolAsset[] = [
  symbol('infantry', 'Infantry', INFANTRY),
  symbol('mechanized-infantry', 'Mechanized Infantry', `${INFANTRY}${ARMOUR}`),
  symbol('motorized-infantry', 'Motorized Infantry', `${INFANTRY}${WHEELS}`),
  symbol('airborne-infantry', 'Airborne Infantry', `${INFANTRY}<path d="M32 28c12-13 25-13 28 0 3-13 16-13 28 0M60 28v24"/>`),
  symbol('air-assault', 'Air Assault', `${INFANTRY}${ROTOR}`),
  symbol('mountain-infantry', 'Mountain Infantry', `${INFANTRY}<path d="M35 55l25-37 25 37z"/>`),
  symbol('amphibious-infantry', 'Amphibious Infantry', `${INFANTRY}<path d="M28 31c8-8 16 8 24 0s16 8 24 0 16 8 24 0M28 49c8-8 16 8 24 0s16 8 24 0 16 8 24 0"/>`),
  symbol('recon', 'Reconnaissance', RECON),
  symbol('armoured-recon', 'Armoured Recon', `${ARMOUR}${RECON}`),
  symbol('armour', 'Armour', ARMOUR),
  symbol('anti-tank', 'Anti-Tank', '<path d="M60 19l28 40H32z"/>'),
  symbol('artillery', 'Artillery', `<circle cx="60" cy="40" r="8" fill="${COLOR}"/>`),
  symbol('rocket-artillery', 'Rocket Artillery', '<path d="M28 54a32 32 0 0 1 64 0M60 51V20m-9 9 9-9 9 9"/>'),
  symbol('mortar', 'Mortar', `<circle cx="60" cy="49" r="7" fill="${COLOR}"/><path d="M60 42V17m-8 8 8-8 8 8"/>`),
  symbol('air-defence', 'Air Defence', '<path d="M28 55a32 32 0 0 1 64 0M60 23v32"/>'),
  symbol('engineers', 'Engineers', '<path d="M34 58V23l26 35 26-35v35"/>'),
  symbol('signals', 'Signals', '<path d="M67 15L38 44h21l-6 23 29-33H61z"/>'),
  symbol('electronic-warfare', 'Electronic Warfare', `<text x="60" y="48" text-anchor="middle" font-family="Arial,sans-serif" font-size="23" font-weight="bold" fill="${COLOR}" stroke="none">EW</text>`),
  symbol('aviation', 'Aviation', ROTOR),
  symbol('unmanned-aircraft', 'Unmanned Aircraft', `<path d="M25 27l35 32 35-32-35 13z" fill="${COLOR}"/>`),
  symbol('medical', 'Medical', `<path d="M52 18h16v14h14v16H68v14H52V48H38V32h14z" fill="${COLOR}"/>`),
  symbol('supply', 'Supply', '<path d="M34 29h52v29H34zM34 29l26-12 26 12M60 29v29"/>'),
  symbol('transport', 'Transport', `<path d="M26 48V28h43l18 15v13H26zM69 28v15h18"/>${WHEELS}`),
  symbol('maintenance', 'Maintenance', '<path d="M37 23a13 13 0 0 0 15 17l25 20 9-9-25-20a13 13 0 0 0-17-15l10 10-7 7z"/>'),
  symbol('workshop', 'Workshop', '<path d="M34 53l18-18M46 22a12 12 0 0 0 15 15l25 20 8-8-25-20a12 12 0 0 0-15-15l8 8-8 8zM28 58h64"/>'),
  symbol('headquarters', 'Headquarters', '<path d="M60 8V0M60 0h31M35 28h50M35 52h50"/>'),
  symbol('military-police', 'Military Police', `<text x="60" y="48" text-anchor="middle" font-family="Arial,sans-serif" font-size="23" font-weight="bold" fill="${COLOR}" stroke="none">MP</text>`),
  symbol('cbrn', 'CBRN', `<text x="60" y="46" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" font-weight="bold" fill="${COLOR}" stroke="none">CBRN</text>`),
  symbol('special-forces', 'Special Forces', `<text x="60" y="47" text-anchor="middle" font-family="Arial,sans-serif" font-size="21" font-weight="bold" fill="${COLOR}" stroke="none">SOF</text>`),
  symbol('marines', 'Marines', ANCHOR),
];
