// ---------- Items sold at the counter ----------
export const ITEMS = {
  chai: { id: 'chai', name: 'Cutting Chai', emoji: '☕', price: 15, key: '1', color: '#c9772b' },
  cigarette: { id: 'cigarette', name: 'Cigarette', emoji: '🚬', price: 20, key: '2', color: '#e9e4d8' },
  paan: { id: 'paan', name: 'Meetha Paan', emoji: '🌿', price: 30, key: '3', color: '#3f9b3a' },
  samosa: { id: 'samosa', name: 'Samosa', emoji: '🥟', price: 15, key: '4', color: '#d79b3d' },
  biscuit: { id: 'biscuit', name: 'Biscuit', emoji: '🍪', price: 10, key: '5', color: '#e0b25a' },
  colddrink: { id: 'colddrink', name: 'Cold Drink', emoji: '🥤', price: 25, key: '6', color: '#b0262a' },
  bunmaska: { id: 'bunmaska', name: 'Bun Maska', emoji: '🍞', price: 20, key: '7', color: '#f1cf7a' },
}
export const ITEM_ORDER = ['chai', 'cigarette', 'paan', 'samosa', 'biscuit', 'colddrink', 'bunmaska']

// ---------- Dealers (wholesale) ----------
// `gives`: what lands in your shop. 'chaiKit' is raw milk+patti that must be brewed.
export const DEALERS = [
  {
    id: 'ramu',
    name: 'Ramu Doodhwala',
    emoji: '🐄',
    tagline: 'Taaza doodh, kadak patti. Subah 5 baje se.',
    color: '#f4f1e8',
    vehicle: '#2f7dd1',
    offers: [
      { id: 'kit1', label: 'Chai Kit (Doodh + Patti)', gives: { chaiKit: 1 }, base: 40, note: 'Brew = 6 cups' },
      { id: 'kit4', label: 'Chai Kit × 4 (bulk)', gives: { chaiKit: 4 }, base: 140, note: 'Save ₹20' },
    ],
  },
  {
    id: 'sharma',
    name: 'Sharma Tobacco Agency',
    emoji: '🧔',
    tagline: 'Wholesale rate, no udhaar.',
    color: '#ffe7c2',
    vehicle: '#c23b22',
    offers: [
      { id: 'cig10', label: 'Cigarettes × 10', gives: { cigarette: 10 }, base: 120 },
      { id: 'cig25', label: 'Cigarettes × 25 (carton)', gives: { cigarette: 25 }, base: 275 },
    ],
  },
  {
    id: 'banarasi',
    name: 'Banarasi Paan Bhandar',
    emoji: '👳',
    tagline: 'Khaike paan Banaras wala…',
    color: '#d9f2d0',
    vehicle: '#2e8b3a',
    unlockDay: 2,
    offers: [
      { id: 'paan5', label: 'Meetha Paan × 5', gives: { paan: 5 }, base: 75 },
      { id: 'paan12', label: 'Meetha Paan × 12', gives: { paan: 12 }, base: 165 },
    ],
  },
  {
    id: 'gupta',
    name: 'Gupta Kirana Wholesale',
    emoji: '🧑‍💼',
    tagline: 'Sab kuch milega. Cash only.',
    color: '#fff2b3',
    vehicle: '#e0a200',
    offers: [
      { id: 'bis10', label: 'Biscuit × 10', gives: { biscuit: 10 }, base: 50 },
      { id: 'sam6', label: 'Samosa × 6', gives: { samosa: 6 }, base: 48 },
      { id: 'cd6', label: 'Cold Drink × 6', gives: { colddrink: 6 }, base: 96, unlockDay: 2 },
      { id: 'bun5', label: 'Bun Maska × 5', gives: { bunmaska: 5 }, base: 55, unlockDay: 3 },
    ],
  },
]

// ---------- Upgrades ----------
export const UPGRADES = [
  { id: 'burner', name: 'Double Burner', emoji: '🔥', cost: 400, desc: 'Chai brews 2× faster.' },
  { id: 'patila', name: 'Bada Patila', emoji: '🫕', cost: 300, desc: 'Each chai kit makes 10 cups instead of 6.' },
  { id: 'radio', name: 'Purana Radio', emoji: '📻', cost: 250, desc: 'Old Bollywood songs. Customers wait 35% longer.' },
  { id: 'bench', name: 'Wooden Bench', emoji: '🪑', cost: 350, desc: 'Comfy customers tip 50% more.' },
  { id: 'led', name: 'LED Signboard', emoji: '💡', cost: 600, desc: 'Flashy sign brings customers faster.' },
]

// ---------- Customers ----------
export const CUSTOMER_TYPES = [
  {
    id: 'student', name: 'College Student', likes: ['chai', 'biscuit', 'samosa', 'bunmaska', 'colddrink'],
    patience: 30, tip: 0.4, shirt: '#3b82c4', pants: '#2b3445', skin: '#c98d5f', hair: '#1b1410', hat: 'cap', hatColor: '#d64545',
    lines: ['Bhaiya jaldi, lecture hai!', 'Udhaar chalega kya? …mazak tha', 'Ek dum kadak wali!'],
  },
  {
    id: 'babu', name: 'Office Babu', likes: ['chai', 'cigarette', 'samosa', 'biscuit'],
    patience: 22, tip: 1.0, shirt: '#f2f2f2', pants: '#3a3a4a', skin: '#b97a4e', hair: '#222', hat: null,
    lines: ['Boss ka call aa raha hai, jaldi!', 'Roz wala, bhaiya.', 'Meeting se bhaag ke aaya hoon.'],
  },
  {
    id: 'auto', name: 'Auto Wale Bhaiya', likes: ['chai', 'cigarette', 'paan', 'bunmaska'],
    patience: 26, tip: 0.7, shirt: '#8a6b3a', pants: '#5c4a2e', skin: '#8f5a35', hair: '#141414', hat: null,
    lines: ['Meter chalu hai boss!', 'Sawaari wait kar rahi hai.', 'Ek chai, ek sutta.'],
  },
  {
    id: 'uncle', name: 'Sharma Uncle', likes: ['paan', 'chai', 'colddrink', 'biscuit'],
    patience: 36, tip: 1.6, shirt: '#e8d9a8', pants: '#f4f0e6', skin: '#c48a5e', hair: '#bdbdbd', hat: 'topi', hatColor: '#f7f7f7',
    lines: ['Beta, hamare zamane mein…', 'Paan mein gulkand zyada daalna.', 'Arey waah, mast dukaan hai!'],
  },
  {
    id: 'biker', name: 'Biker Bro', likes: ['cigarette', 'colddrink', 'samosa', 'chai'],
    patience: 18, tip: 1.2, shirt: '#1d1d1d', pants: '#273a5c', skin: '#a8714a', hair: '#2a1a10', hat: 'cap', hatColor: '#111',
    lines: ['Bro, fast fast!', 'Ride pe nikalna hai.', 'Chill hai bhai, bas jaldi.'],
  },
  {
    id: 'aunty', name: 'Aunty Ji', likes: ['samosa', 'biscuit', 'chai', 'bunmaska', 'colddrink'],
    patience: 28, tip: 0.9, shirt: '#c2367a', pants: '#e3a21a', skin: '#c78f63', hair: '#111', hat: 'dupatta', hatColor: '#e3a21a',
    lines: ['Bhaiya, fresh hai na?', 'Bachchon ke liye bhi pack kar do.', 'Kitna hua? Thoda kam karo.'],
  },
  // ---------- YouTube / Insta creator archetypes ----------
  {
    id: 'foodvlogger', name: 'Food Vlogger', badge: '📹 Food Vlog', likes: ['chai', 'samosa', 'bunmaska', 'paan'],
    patience: 26, tip: 1.4, shirt: '#ff7a1a', pants: '#2b3445', skin: '#c48a5e', hair: '#1b1410', hat: null,
    extras: ['glasses'], films: 'camera', viral: true,
    lines: ['Hello doston! Aaj hum aaye hain DELUXE SHOP pe!', 'Iska taste… ek dum mind-blowing!', 'Comment karke batao kaisa laga!'],
  },
  {
    id: 'reelqueen', name: 'Reel Queen', badge: '💃 Reels', likes: ['colddrink', 'chai', 'paan', 'biscuit'],
    patience: 20, tip: 1.6, shirt: '#e84393', pants: '#f8f1ff', skin: '#d39b72', hair: '#2a160a', hat: null,
    extras: ['bun'], films: 'phone', dance: true, viral: true,
    lines: ['Ek reel bana loon? Trending audio hai!', 'Aesthetic tapri, vibe check ✨', 'Chai with a view, hashtag blessed'],
  },
  {
    id: 'prankster', name: 'Prank YouTuber', badge: '🤡 Prank', likes: ['cigarette', 'samosa', 'colddrink', 'chai'],
    patience: 24, tip: 0.8, shirt: '#2ecc71', pants: '#333', skin: '#b97a4e', hair: '#111', hat: 'cap', hatColor: '#f1c40f',
    extras: [], films: 'gopro', prank: true,
    lines: ['Bhaiya, kya aap… ek minute, camera kahan hai?', 'Ek chai, aur… nahi kuch nahi 😏', 'Bro trust me, ye normal video hai'],
  },
  {
    id: 'gamer', name: 'Gamer Streamer', badge: '🎮 Live', likes: ['colddrink', 'samosa', 'biscuit', 'chai'],
    patience: 19, tip: 1.1, shirt: '#6c3ce0', pants: '#1d1d2b', skin: '#c08458', hair: '#0d0d0d', hat: null,
    extras: ['headphones'], films: 'phone',
    lines: ['Chat, ruko, chai le raha hoon', 'Bhai jaldi, match mein revive chahiye!', 'GG bhaiya, GG'],
  },
  {
    id: 'motovlogger', name: 'Motovlogger', badge: '🏍️ Moto', likes: ['chai', 'cigarette', 'colddrink', 'bunmaska'],
    patience: 22, tip: 1.3, shirt: '#e74c3c', pants: '#222', skin: '#a8714a', hair: '#1a1a1a', hat: null,
    extras: ['helmet'], films: 'gopro', viral: true,
    lines: ['Guys, tapri stop! Ride se pehle chai zaroori hai', 'Helmet pehno, chai piyo, safe raho!', 'Next stop — Lonavala!'],
  },
  {
    id: 'techreviewer', name: 'Tech Reviewer', badge: '📱 Unboxing', likes: ['biscuit', 'chai', 'colddrink'],
    patience: 30, tip: 0.9, shirt: '#34495e', pants: '#2c2c2c', skin: '#c48a5e', hair: '#2b1b10', hat: null,
    extras: ['glasses'], films: 'phone',
    lines: ['Is biscuit ki build quality dekho…', 'Packaging premium hai, 8/10', 'Battery… matlab chai, kitni der chalegi?'],
  },
]

export const DAY_LENGTH = 120 // seconds of real time per in-game day (7 AM → 10 PM)
export const RENT = 60
export const SLOTS = [-1.35, 0, 1.35] // counter positions (x)

// ---------- Anger ----------
export const SCENE_TIME = 3.6 // seconds a furious customer spends making a scene
export const ANNOYED_LINES = ['Bhaiya, kitna time?', 'Hello? Koi hai?', 'Jaldi karo na yaar…', 'Main bhi line mein hoon!', '*sigh*… aaj hi milega?']
export const ANGRY_LINES = ['Arey bhai!! Kab se khada hoon!', 'Ye kya tamasha hai?!', 'Service hai ya mazaak?!', 'Neend mein ho kya?!', 'Haath chalao bhaiya!!']
export const SCENE_LINES = [
  'BEKAAR DUKAAN! Kabhi nahi aaunga!!',
  'Main sabko bataunga! 1 STAR!!',
  'Manager ko bulao!! …oh, tum hi ho?!',
  'Aadha ghanta! AADHA GHANTA!!',
  'Isse achha toh ghar pe chai bana loon!',
]
