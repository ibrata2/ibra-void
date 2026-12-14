export const limit = 70;
export const districts = [
  { name: 'حي السوق', street: '#44464a', masonry: '#b8a393', light: 0xffdfbd, heat: 0xff9e46, type: 'market' },
  { name: 'منطقة الميناء', street: '#3a474c', masonry: '#9faaa9', light: 0xe2edf6, heat: 0x83d7f0, type: 'port' },
  { name: 'وسط المدينة', street: '#3d454d', masonry: '#a3b5c0', light: 0xf7e5cd, heat: 0xf9b757, type: 'downtown' },
  { name: 'الحي السكني', street: '#41473d', masonry: '#b8af9d', light: 0xffdbac, heat: 0xf3b877, type: 'garden' },
];
export const districtAt = stage => districts[(stage - 1) % districts.length];
export const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
export const caught = (d, radius, size) => size <= radius * .97 && d < radius - size * .2;
export function radiusFor(score) {
  return 1.78 + Math.min(score, 82) / 111
    + Math.min(Math.max(score - 82, 0), 208) / 118
    + Math.min(Math.max(score - 290, 0), 641) / 94;
}
export function rng(seed) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
