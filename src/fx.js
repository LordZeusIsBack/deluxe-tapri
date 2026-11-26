// Shared, mutable per-frame effect values (kept out of React state on purpose).
export const fx = {
  shake: 0, // camera shake strength
  counter: 0, // counter rattle strength
}
export function bump(shake = 0.05, counter = 1) {
  fx.shake = Math.min(0.35, fx.shake + shake)
  fx.counter = Math.min(1.5, fx.counter + counter)
}
