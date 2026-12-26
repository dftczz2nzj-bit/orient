// Les 17 grandes routes historiques : étapes, prospérité de départ aux cinq époques (0 = encore à naître ou déjà éteinte).
// mode : absent = par terre ; 'mixte' ; 'mer'. riv : rivales de l'autre élément. base : solidité propre.
export const VOIES_HIST = [
  { id: 'soie', nom: 'Route de la soie', et: ["Chang'an", 'Lanzhou', 'Dunhuang', 'Turfan', 'Kachgar', 'Samarcande', 'Boukhara', 'Merv', 'Nichapour', 'Hamadan', 'Mossoul', 'Alep', 'Antioche'], pros: [38, 32, 26, 22, 18], riv: ['epices', 'mersud'] },
  { id: 'gtr', nom: 'Grand Trunk Road', et: ['Kaboul', 'Peshawar', 'Lahore', 'Delhi', 'Agra', 'Bénarès', 'Patna', 'Dacca'], pros: [35, 55, 45, 42, 60] },
  { id: 'royale', nom: 'Voie royale d’Orient', et: ['Smyrne', 'Konya', 'Mossoul', 'Ctésiphon', 'Hamadan', 'Ispahan'], pros: [30, 38, 28, 26, 25] },
  { id: 'encens', nom: 'Route de l’encens', et: ['Sanaa', 'La Mecque', 'Médine', 'Pétra', 'Gaza'], pros: [28, 25, 22, 20, 18], riv: ['epices'] },
  { id: 'romaine', nom: 'Voie romaine', et: ['Alexandrie', 'Gaza', 'Damas', 'Alep', 'Antioche', 'Konya', 'Smyrne', 'Constantinople'], pros: [40, 45, 40, 36, 38] },
  { id: 'tokaido', nom: 'Tōkaidō', et: ['Edo', 'Kamakura', 'Kyoto', 'Ōsaka'], pros: [25, 50, 58, 58, 60], base: 18 },
  { id: 'the', nom: 'Route du thé et des chevaux', et: ['Lijiang', 'Dali', 'Lhassa'], pros: [32, 35, 38, 38, 30] },
  { id: 'karakoram', nom: 'Route du Karakoram', et: ['Srinagar', 'Leh', 'Yarkand', 'Kachgar'], pros: [22, 25, 25, 25, 28] },
  { id: 'canal', nom: 'Chaussée du Grand Canal', et: ['Pékin', 'Kaifeng', 'Nankin', 'Hangzhou'], pros: [55, 48, 60, 58, 40], base: 20 },
  { id: 'hajj', nom: 'Route du Hajj', et: ['Constantinople', 'Konya', 'Alep', 'Damas', 'Tabuk', 'Médine', 'La Mecque', 'Djeddah'], pros: [42, 48, 44, 38, 40], base: 26 },
  { id: 'mandarine', nom: 'Route mandarine', et: ['Thang Long', 'Thanh Hoa', 'Hué', 'Vijaya', 'Saïgon'], pros: [22, 24, 28, 28, 40] },
  { id: 'deccan', nom: 'Route du Deccan', et: ['Agra', 'Gwalior', 'Burhanpur', 'Ahmednagar', 'Golconda', 'Masulipatnam'], pros: [30, 42, 36, 28, 30], riv: ['mousson'] },
  { id: 'epices', nom: 'Route des épices', et: ['Malacca', 'Aceh', 'Galle', 'Calicut', 'Aden', 'Djeddah', 'Suez', 'Le Caire', 'Alexandrie'], mode: 'mer', pros: [48, 40, 34, 38, 58], riv: ['soie', 'encens'] },
  { id: 'mousson', nom: 'Route de la mousson', et: ['Cambay', 'Mascate', 'Aden', 'Mogadiscio', 'Malindi', 'Mombasa', 'Zanzibar', 'Kilwa'], mode: 'mer', pros: [45, 36, 34, 36, 34], riv: ['deccan'] },
  { id: 'mersud', nom: 'Route des mers du Sud', et: ['Quanzhou', 'Canton', 'Hué', 'Saïgon', 'Ayutthaya', 'Patani', 'Malacca'], mode: 'mer', pros: [40, 44, 46, 48, 56], riv: ['soie'] },
  { id: 'moluques', nom: 'Route des Moluques', et: ['Ternate', 'Ambon', 'Makassar', 'Gresik', 'Banten', 'Malacca'], mode: 'mer', pros: [44, 52, 42, 34, 30] },
  { id: 'nagasaki', nom: 'Route de la nef de Chine', et: ['Goa', 'Cochin', 'Malacca', 'Macao', 'Nagasaki'], mode: 'mer', pros: [0, 50, 0, 0, 0] },
];
