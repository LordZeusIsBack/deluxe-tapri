import * as THREE from 'three'

const cache = {}

function make(key, w, h, draw) {
  if (cache[key]) return cache[key]
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  cache[key] = t
  return t
}

export function signTexture() {
  return make('sign', 1024, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h)
    grd.addColorStop(0, '#d7261e')
    grd.addColorStop(1, '#9e1410')
    g.fillStyle = grd
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#ffd23f'
    g.lineWidth = 12
    g.strokeRect(10, 10, w - 20, h - 20)
    g.fillStyle = '#ffd23f'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.shadowColor = 'rgba(0,0,0,.5)'
    g.shadowOffsetY = 6
    g.font = '900 120px "Baloo 2", "Arial Black", sans-serif'
    g.fillText('DELUXE SHOP', w / 2, h * 0.42)
    g.shadowOffsetY = 3
    g.fillStyle = '#ffffff'
    g.font = '700 40px "Baloo 2", sans-serif'
    g.fillText('पान • चाय • सिगरेट • कोल्ड ड्रिंक', w / 2, h * 0.8)
  })
}

export function posterTexture() {
  return make('poster', 256, 320, (g, w, h) => {
    g.fillStyle = '#fff6d6'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#c0392b'
    g.lineWidth = 8
    g.strokeRect(6, 6, w - 12, h - 12)
    g.fillStyle = '#c0392b'
    g.textAlign = 'center'
    g.font = '800 44px "Baloo 2", sans-serif'
    g.fillText('आज नकद', w / 2, 90)
    g.fillText('कल उधार', w / 2, 150)
    g.fillStyle = '#333'
    g.font = '700 26px "Baloo 2", sans-serif'
    g.fillText('Aaj Nagad,', w / 2, 210)
    g.fillText('Kal Udhaar', w / 2, 245)
    g.font = '40px serif'
    g.fillText('🙏', w / 2, 295)
  })
}

export function menuTexture() {
  return make('menu', 256, 384, (g, w, h) => {
    g.fillStyle = '#1f3b2a'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#8b5a2b'
    g.lineWidth = 14
    g.strokeRect(0, 0, w, h)
    g.fillStyle = '#fff'
    g.textAlign = 'left'
    g.font = '800 34px "Baloo 2", sans-serif'
    g.fillText('MENU', 80, 50)
    g.font = '600 24px "Baloo 2", sans-serif'
    const rows = [['Chai', 15], ['Cigarette', 20], ['Paan', 30], ['Samosa', 15], ['Biscuit', 10], ['Cold Drink', 25], ['Bun Maska', 20]]
    rows.forEach(([n, p], i) => {
      g.fillStyle = '#f5f0d0'
      g.fillText(n, 24, 100 + i * 40)
      g.fillStyle = '#ffd23f'
      g.fillText('₹' + p, 180, 100 + i * 40)
    })
  })
}

export function windowTexture(seed = 1) {
  return make('win' + seed, 128, 256, (g, w, h) => {
    const walls = ['#d9a066', '#b5c7d3', '#e3c9a1', '#c98f8f', '#9fc29c', '#e8e0c8']
    g.fillStyle = walls[seed % walls.length]
    g.fillRect(0, 0, w, h)
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 3; x++) {
        const lit = ((seed * 7 + x * 3 + y * 5) % 4) === 0
        g.fillStyle = lit ? '#ffe9a6' : '#3c4a5a'
        g.fillRect(14 + x * 38, 14 + y * 40, 24, 26)
        g.fillStyle = 'rgba(0,0,0,.25)'
        g.fillRect(14 + x * 38, 38 + y * 40, 24, 3)
      }
    }
  })
}
