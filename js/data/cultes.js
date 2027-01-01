// Quel lieu de culte pour quel lieu : en Afrique, des églises chez les Éthiopiens, des mosquées ailleurs.
import { POLITIES } from './polities.js';
export function culte(s) { const c = s.relC || s.culture; if (c !== 'af') return c; if (s.owner && POLITIES[s.owner]?.culture === 'af') return s.owner === 'et' ? 'af' : 'afm'; return s.lat > 8 && s.lat < 16 && s.lon > 35.5 && s.lon < 40.5 ? 'af' : 'afm'; }
