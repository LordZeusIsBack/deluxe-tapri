import { create } from 'zustand'
import { ITEMS, ITEM_ORDER, DEALERS, UPGRADES, CUSTOMER_TYPES, DAY_LENGTH, RENT, SLOTS, SCENE_LINES, SCENE_TIME } from './data'
import { sfx } from './audio'
import { music } from './music'
import { cloud } from './cloud'

const SAVE_KEY = 'deluxe-shop-save-v1'
let uid = 1
const rand = (a, b) => a + Math.random() * (b - a)
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

function rollMarket() {
  const m = {}
  DEALERS.forEach((d) => d.offers.forEach((o) => { m[o.id] = +(rand(0.8, 1.25)).toFixed(2) }))
  return m
}

function freshState() {
  return {
    money: 300,
    day: 1,
    reputation: 50,
    stock: { chai: 6, cigarette: 10, paan: 0, samosa: 0, biscuit: 8, colddrink: 0, bunmaska: 0 },
    chaiKit: 2,
    menu: ['chai', 'cigarette', 'biscuit'],
    upgrades: {},
    market: rollMarket(),
    prevMarket: {},
    bestDay: 0,
  }
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

function loadContinuable() {
  const s = loadSave()
  return s && !s.gameOver ? s : null
}

function writeLocal(data) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)) } catch { /* storage unavailable */ }
}

function clearLocal() {
  try { localStorage.removeItem(SAVE_KEY) } catch { /* ignore */ }
}

// Cloud saves are debounced so a burst of purchases becomes one request.
let cloudTimer = null
let cloudPending = null
function flushCloud() {
  clearTimeout(cloudTimer)
  cloudTimer = null
  const data = cloudPending
  cloudPending = null
  if (!data) return
  cloud.save(data).catch(() => useGame.getState().toast('☁️ Cloud save failed — progress is kept on this device', 'bad'))
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushCloud)
}

function persist(s) {
  const { money, day, reputation, stock, chaiKit, menu, upgrades, market, prevMarket, bestDay, user, phase } = s
  const data = { money, day, reputation, stock, chaiKit, menu, upgrades, market, prevMarket, bestDay, savedAt: Date.now(), owner: user?.username || null, ...(phase === 'gameover' && { gameOver: true }) }
  writeLocal(data)
  if (user) {
    cloudPending = data
    clearTimeout(cloudTimer)
    cloudTimer = setTimeout(flushCloud, 1500)
  }
}

const emptyStats = () => ({ earned: 0, tips: 0, spent: 0, served: 0, lost: 0 })

export const useGame = create((set, get) => ({
  ...freshState(),
  phase: 'title', // title | playing | paused | dayEnd | gameover
  hasSave: !!loadContinuable(),
  time: 0,
  customers: [],
  tray: {},
  floaters: [],
  deliveries: [],
  toasts: [],
  brewing: null, // { t, dur }
  spawnIn: 2,
  stats: emptyStats(),
  panel: null, // 'dealers' | 'upgrades' | null
  serveFx: { n: 0, slot: 0 }, // bumps → shopkeeper hand-over + coin burst
  sceneFx: { n: 0, slot: 0, id: null, broken: null }, // a customer lost it
  sorryFx: { n: 0, slot: 0 }, // shopkeeper apologised
  nightWarned: false,
  user: null, // { id, username } when logged in
  authChecked: false,

  // ---------- account + cloud save ----------
  async initAuth() {
    const user = await cloud.me()
    set({ user, authChecked: true })
    if (user) await get().syncFromCloud()
  },
  async login(mode, username, password) {
    const user = mode === 'signup' ? await cloud.signup(username, password) : await cloud.login(username, password)
    set({ user })
    await get().syncFromCloud()
    get().toast(`👋 Namaste, ${user.username}! Progress will be saved to your account.`, 'good')
  },
  async logout() {
    flushCloud()
    await cloud.logout().catch(() => {})
    clearLocal() // the save on this device belonged to the account
    set({ user: null, hasSave: false })
  },
  // Pick the newest of the cloud save and this device's save, and make both match.
  async syncFromCloud() {
    const { user } = get()
    if (!user) return
    let remote = null
    try { remote = (await cloud.load())?.data || null } catch { return }
    const local = loadSave()
    const localUsable = local && (!local.owner || local.owner === user.username)
    if (remote && (!localUsable || (remote.savedAt || 0) >= (local.savedAt || 0))) {
      writeLocal({ ...remote, owner: user.username })
    } else if (localUsable) {
      const data = { ...local, owner: user.username, savedAt: local.savedAt || Date.now() }
      writeLocal(data)
      await cloud.save(data).catch(() => {})
    } else {
      clearLocal() // someone else's save on a shared device
    }
    set({ hasSave: !!loadContinuable() })
  },

  // ---------- lifecycle ----------
  newGame() {
    const s = freshState()
    set({ ...s, phase: 'playing', time: 0, customers: [], tray: {}, floaters: [], deliveries: [], brewing: null, spawnIn: 2, stats: emptyStats(), panel: null, nightWarned: false })
    persist(get())
    music.setBoost(false)
  },
  continueGame() {
    const saved = loadContinuable()
    if (!saved) return get().newGame()
    const { savedAt, owner, gameOver, ...s } = saved
    set({ ...freshState(), ...s, phase: 'playing', time: 0, customers: [], tray: {}, floaters: [], deliveries: [], brewing: null, spawnIn: 2, stats: emptyStats(), panel: null, nightWarned: false })
    music.setBoost(!!s.upgrades?.radio)
  },
  togglePause() {
    const p = get().phase
    if (p === 'playing') set({ phase: 'paused' })
    else if (p === 'paused') set({ phase: 'playing' })
  },
  setPanel(panel) { set({ panel }) },

  toast(text, kind = 'info') {
    const id = uid++
    set((s) => ({ toasts: [...s.toasts, { id, text, kind }] }))
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 2600)
  },
  floater(text, pos, color = '#ffd84a') {
    const id = uid++
    set((s) => ({ floaters: [...s.floaters, { id, text, pos, color, born: performance.now() }] }))
    setTimeout(() => set((s) => ({ floaters: s.floaters.filter((f) => f.id !== id) })), 1600)
  },

  // ---------- main loop (called ~10×/sec) ----------
  tick(dt) {
    const s = get()
    if (s.phase !== 'playing' || s.panel) return
    const time = s.time + dt
    let { spawnIn, reputation, stats } = s
    let brewing = s.brewing
    let stock = s.stock
    let changed = {}

    // brewing chai
    if (brewing) {
      brewing = { ...brewing, t: brewing.t + dt }
      if (brewing.t >= brewing.dur) {
        const cups = s.upgrades.patila ? 10 : 6
        stock = { ...stock, chai: stock.chai + cups }
        brewing = null
        sfx.ding()
        get().toast(`☕ Chai ready! +${cups} cups`, 'good')
      }
      changed.brewing = brewing
      changed.stock = stock
    }

    // patience → annoyance → anger → a full-blown scene
    const patienceMul = s.upgrades.radio ? 1 / 1.35 : 1
    const scenes = []
    let customers = s.customers.map((c) => {
      if (c.state === 'scene') {
        const sceneT = c.sceneT + dt
        if (sceneT >= SCENE_TIME) return { ...c, sceneT, state: 'leaving', mood: 'angry' }
        return { ...c, sceneT }
      }
      if (c.state !== 'waiting') return c
      const patience = c.patience - dt * patienceMul
      const ratio = patience / c.maxPatience
      // grumble out loud once when crossing into the angry zone
      if (ratio < 0.35 && c.patience / c.maxPatience >= 0.35) sfx.grumble()
      if (patience <= 0) {
        scenes.push(c)
        return { ...c, patience: 0, state: 'scene', sceneT: 0, mood: 'angry', sceneLine: pick(SCENE_LINES) }
      }
      return { ...c, patience }
    })

    let sceneFx = s.sceneFx
    if (scenes.length) {
      const c = scenes[0]
      sfx.shout()
      setTimeout(() => sfx.gasp(), 700)
      reputation = Math.max(0, reputation - 8 * scenes.length)
      stats = { ...stats, lost: stats.lost + scenes.length, scenes: (stats.scenes || 0) + scenes.length }
      // he swipes something off the counter
      const breakable = ['chai', ...ITEM_ORDER.filter((k) => k !== 'chai')].filter((k) => (stock[k] || 0) > 0)
      const broken = breakable.length ? (Math.random() < 0.6 && stock.chai > 0 ? 'chai' : pick(breakable)) : null
      if (broken) {
        stock = { ...stock, [broken]: stock[broken] - 1 }
        changed.stock = stock
        setTimeout(() => get().floater(`💥 ${ITEMS[broken].emoji} gira diya! −1`, [SLOTS[c.slot] + 0.3, 1.9, 1.5], '#ff9f43'), 1300)
      }
      sceneFx = { n: s.sceneFx.n + 1, slot: c.slot, id: c.id, broken }
      get().floater('😡 TAMASHA!', [SLOTS[c.slot], 2.9, 1.7], '#ff4d4f')
      const ct = CUSTOMER_TYPES.find((t) => t.id === c.type)
      get().toast(`😤 ${ct.name} is making a scene! −8 ★`, 'bad')
      if (ct.films) {
        reputation = Math.max(0, reputation - 10)
        setTimeout(() => get().toast('📉 Roast video uploaded: “WORST TAPRI EVER??” −10 ★', 'bad'), 1600)
      }
      // anger is contagious: everyone else in line gets more impatient
      const sceneIds = new Set(scenes.map((x) => x.id))
      let spread = false
      customers = customers.map((x) => {
        if (x.state !== 'waiting' || sceneIds.has(x.id)) return x
        spread = true
        return { ...x, patience: Math.max(0.5, x.patience - x.maxPatience * 0.18) }
      })
      if (spread) setTimeout(() => get().toast('😠 Gussa phail raha hai! The whole line is getting restless', 'bad'), 900)
    }

    // night: people are tired and less patient
    let nightWarned = s.nightWarned
    if (!nightWarned && time / DAY_LENGTH > 0.75) {
      nightWarned = true
      get().toast('🌙 Raat ho gayi — tired customers have less patience now!', 'info')
    }

    // spawn
    spawnIn -= dt
    const closing = time > DAY_LENGTH - 6
    if (spawnIn <= 0 && !closing) {
      const used = new Set(customers.filter((c) => c.state !== 'leaving').map((c) => c.slot))
      const free = SLOTS.map((_, i) => i).filter((i) => !used.has(i))
      if (free.length) {
        customers = [...customers, makeCustomer(pick(free), s, time)]
      }
      const base = 7.5 - reputation / 25 - (s.upgrades.led ? 1.8 : 0) - Math.min(s.day, 6) * 0.25
      const rush = time < (s.rushUntil || 0)
      spawnIn = Math.max(rush ? 1.4 : 2.2, (base + rand(-1.2, 1.5)) * (rush ? 0.5 : 1))
    }

    // end of day once the street is empty
    if (time >= DAY_LENGTH && customers.length === 0) {
      const rentPaid = RENT + (s.day - 1) * 10
      const money = s.money - rentPaid
      const bestDay = Math.max(s.bestDay, stats.earned + stats.tips)
      // unserved tray items go back on the shelf
      const back = { ...stock }
      Object.entries(s.tray).forEach(([k, v]) => { back[k] += v })
      // a half-brewed patila still finishes overnight
      if (brewing) back.chai += s.upgrades.patila ? 10 : 6
      set({ ...changed, stock: back, customers, time, stats: { ...stats, rent: rentPaid }, reputation, money, bestDay, phase: money < 0 ? 'gameover' : 'dayEnd', brewing: null, tray: {} })
      persist(get())
      sfx.bell()
      return
    }

    set({ ...changed, customers, time, spawnIn, reputation, stats, sceneFx, nightWarned })
  },

  // customer reached the counter
  arrive(id) {
    set((s) => ({ customers: s.customers.map((c) => (c.id === id && c.state === 'walking' ? { ...c, state: 'waiting' } : c)) }))
  },
  removeCustomer(id) {
    set((s) => ({ customers: s.customers.filter((c) => c.id !== id) }))
  },

  // ---------- counter actions ----------
  addToTray(item) {
    const s = get()
    if (s.phase !== 'playing') return
    if (!s.menu.includes(item) && s.stock[item] <= 0) return
    if (s.stock[item] <= 0) {
      sfx.error()
      get().toast(item === 'chai' ? '☕ No chai! Brew a fresh batch.' : `${ITEMS[item].emoji} Out of stock — call a dealer!`, 'bad')
      return
    }
    sfx.pick()
    set({ stock: { ...s.stock, [item]: s.stock[item] - 1 }, tray: { ...s.tray, [item]: (s.tray[item] || 0) + 1 } })
  },
  removeFromTray(item) {
    const s = get()
    if (!s.tray[item]) return
    sfx.click()
    const tray = { ...s.tray, [item]: s.tray[item] - 1 }
    if (!tray[item]) delete tray[item]
    set({ tray, stock: { ...s.stock, [item]: s.stock[item] + 1 } })
  },
  clearTray() {
    const s = get()
    const stock = { ...s.stock }
    Object.entries(s.tray).forEach(([k, v]) => { stock[k] += v })
    set({ tray: {}, stock })
  },

  brew() {
    const s = get()
    if (s.phase !== 'playing') return
    if (s.brewing) return
    if (s.chaiKit <= 0) {
      sfx.error()
      get().toast('🥛 No doodh-patti left! Order from Ramu Doodhwala.', 'bad')
      return
    }
    sfx.brew()
    set({ chaiKit: s.chaiKit - 1, brewing: { t: 0, dur: s.upgrades.burner ? 3 : 6 } })
  },

  apologize(id) {
    const s = get()
    const c = s.customers.find((x) => x.id === id)
    if (!c || c.state !== 'waiting' || c.calmed) return
    if (c.patience / c.maxPatience > 0.45) return
    sfx.sorry()
    get().floater('🙏 Sorry sahab, bas 1 minute!', [SLOTS[c.slot], 2.7, 1.2], '#ffffff')
    set({
      customers: s.customers.map((x) => (x.id === id ? { ...x, calmed: true, patience: Math.min(x.maxPatience, x.patience + x.maxPatience * 0.35) } : x)),
      sorryFx: { n: s.sorryFx.n + 1, slot: c.slot },
    })
  },

  canServe(c) {
    const tray = get().tray
    return c.order.every((o) => (tray[o.item] || 0) >= o.qty)
  },

  serve(id) {
    const s = get()
    const c = s.customers.find((x) => x.id === id)
    if (!c || c.state !== 'waiting') return
    if (!get().canServe(c)) {
      sfx.error()
      const missing = c.order.filter((o) => (s.tray[o.item] || 0) < o.qty).map((o) => ITEMS[o.item].emoji).join(' ')
      get().toast(`Tray mein ${missing} nahi hai!`, 'bad')
      return
    }
    const tray = { ...s.tray }
    let bill = 0
    c.order.forEach((o) => {
      tray[o.item] -= o.qty
      if (!tray[o.item]) delete tray[o.item]
      bill += ITEMS[o.item].price * o.qty
    })
    const type = CUSTOMER_TYPES.find((t) => t.id === c.type)
    const ratio = c.patience / c.maxPatience
    let tip = Math.round(bill * 0.35 * ratio * type.tip * (s.upgrades.bench ? 1.5 : 1))
    if (ratio > 0.75) tip += 5 // super fast service bonus
    if (c.calmed) tip = 0 // you already begged for forgiveness, no tip for you
    let repGain = ratio > 0.5 ? 3 : 1
    let rushUntil = s.rushUntil || 0
    if (type.viral && ratio > 0.5) {
      // a happy creator posts about you → reputation + a rush of new customers
      repGain += 6
      rushUntil = s.time + 25
      setTimeout(() => get().toast(`📈 ${type.name}'s video went viral! Rush incoming for a while!`, 'good'), 900)
      setTimeout(() => get().floater('❤️ 👍 🔥 +6★', [SLOTS[c.slot], 3.0, 1.7], '#ff6b9d'), 600)
    }
    if (type.prank && Math.random() < 0.4) {
      tip += bill // "It's a prank!" — pays double
      setTimeout(() => get().floater("😂 IT'S A PRANK! Double paisa!", [SLOTS[c.slot], 3.0, 1.7], '#7cf29a'), 500)
    }
    const pos = [SLOTS[c.slot], 2.7, 1.7]
    sfx.register()
    setTimeout(() => sfx.coin(), 180)
    get().floater(`+₹${bill}`, pos, '#ffd84a')
    if (tip > 0) setTimeout(() => get().floater(`Tip ₹${tip} 🙏`, [pos[0] + 0.3, pos[1] - 0.2, pos[2]], '#7cf29a'), 350)
    set({
      tray,
      money: s.money + bill + tip,
      reputation: Math.min(100, s.reputation + repGain),
      rushUntil,
      stats: { ...s.stats, earned: s.stats.earned + bill, tips: s.stats.tips + tip, served: s.stats.served + 1 },
      customers: s.customers.map((x) => (x.id === id ? { ...x, state: 'leaving', mood: 'happy', paid: bill + tip } : x)),
      serveFx: { n: s.serveFx.n + 1, slot: c.slot },
    })
  },

  // ---------- dealers & upgrades ----------
  priceOf(offerId, base) {
    return Math.round(base * (get().market[offerId] || 1))
  },
  buy(dealerId, offerId) {
    const s = get()
    const dealer = DEALERS.find((d) => d.id === dealerId)
    const offer = dealer.offers.find((o) => o.id === offerId)
    const price = get().priceOf(offerId, offer.base)
    if (s.money < price) {
      sfx.error()
      get().toast('💸 Paisa kam hai, seth!', 'bad')
      return
    }
    sfx.buy()
    const id = uid++
    const menu = new Set(s.menu)
    Object.keys(offer.gives).forEach((k) => { if (ITEMS[k]) menu.add(k) })
    set({
      money: s.money - price,
      stats: { ...s.stats, spent: s.stats.spent + price },
      menu: ITEM_ORDER.filter((k) => menu.has(k)),
      deliveries: [...s.deliveries, { id, dealerId, gives: offer.gives, color: dealer.vehicle, label: offer.label }],
    })
    get().toast(`🛵 ${dealer.name} is on the way!`, 'info')
    persist(get())
  },
  receiveDelivery(id) {
    const s = get()
    const d = s.deliveries.find((x) => x.id === id)
    if (!d) return
    const stock = { ...s.stock }
    let chaiKit = s.chaiKit
    Object.entries(d.gives).forEach(([k, v]) => {
      if (k === 'chaiKit') chaiKit += v
      else stock[k] = (stock[k] || 0) + v
    })
    sfx.thud()
    get().floater('📦 Maal aa gaya!', [-2.6, 2.2, 1.2], '#9ad8ff')
    set({ stock, chaiKit, deliveries: s.deliveries.filter((x) => x.id !== id) })
    persist(get())
  },
  buyUpgrade(id) {
    const s = get()
    const up = UPGRADES.find((u) => u.id === id)
    if (s.upgrades[id]) return
    if (s.money < up.cost) {
      sfx.error()
      get().toast('💸 Abhi itne paise nahi hain!', 'bad')
      return
    }
    sfx.bell()
    set({ money: s.money - up.cost, upgrades: { ...s.upgrades, [id]: true }, stats: { ...s.stats, spent: s.stats.spent + up.cost } })
    if (id === 'radio') music.setBoost(true)
    get().toast(`${up.emoji} ${up.name} installed!`, 'good')
    persist(get())
  },

  nextDay() {
    const s = get()
    // deliver anything still in transit instantly
    s.deliveries.forEach((d) => get().receiveDelivery(d.id))
    set({
      day: s.day + 1,
      time: 0,
      phase: 'playing',
      prevMarket: s.market,
      market: rollMarket(),
      stats: emptyStats(),
      spawnIn: 2,
      customers: [],
      panel: null,
      nightWarned: false,
      rushUntil: 0,
    })
    persist(get())
  },
}))

function makeCustomer(slot, s, time = 0) {
  const creators = CUSTOMER_TYPES.filter((t) => t.films)
  const regulars = CUSTOMER_TYPES.filter((t) => !t.films)
  const type = pick(Math.random() < 0.35 ? creators : regulars)
  // customers only ask for things your shop is known for (menu), favouring what they like
  let pool = type.likes.filter((i) => s.menu.includes(i))
  if (!pool.length) pool = s.menu
  const n = Math.random() < 0.45 ? 1 : Math.random() < 0.75 ? 2 : 3
  const chosen = []
  for (let i = 0; i < n && pool.length; i++) {
    const item = pick(pool)
    pool = pool.filter((p) => p !== item)
    chosen.push({ item, qty: Math.random() < 0.2 ? 2 : 1 })
  }
  const night = time / DAY_LENGTH > 0.75
  const maxPatience = (type.patience + rand(-3, 4) + chosen.length * 3) * (night ? 0.78 : 1)
  const fromLeft = Math.random() < 0.5
  return {
    id: uid++,
    type: type.id,
    slot,
    order: chosen,
    line: pick(type.lines),
    patience: maxPatience,
    maxPatience,
    state: 'walking',
    mood: 'neutral',
    fromLeft,
    seed: Math.random(),
  }
}

if (import.meta.env.DEV) window.__game = useGame
