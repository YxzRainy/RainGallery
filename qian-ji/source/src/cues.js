export const DROP = 2.25;
export const DOWN = 62.5;
export const CONTACT = 65.3;
export const LAKE_Z = 1.6;
export const POINT_Y = 1.918 + 2 * 0.051 - 0.042 + 0.568;
export const FLASHES = [16.42, 19.55, 26.35, 33.15, 39.95, 46.75, 53.55, 56.95];
const keys = [
  [0, 0],
  [DROP, 2.25],
  [3.3, 3.23],
  [4.47, 4.04],
  [6.43, 5.03],
  [8.65, 6.04],
  [10.32, 6.89],
  [12.52, 8.02],
  [13.06, 8.39],
  [13.82, 9.1],
  [14.58, 9.77],
  [15.04, 10.1],
  [16.42, 10.73],
  [17.55, 11.21],
  [19.55, 12.05]
];
for (let i = 0; i < 11; i++) {
  const a = 19.55 + i * 3.4, b = 12.05 + i * 0.89;
  keys.push([a + 1.384, b + 0.264], [a + 3.4, b + 0.89]);
}
keys.push([57.8, 22.11], [59.76, 23.05], [60.44, 23.51], [DOWN, 24.44], [CONTACT, 26.45], [67.19, 27.52], [68, 28]);
const slope = (i) => (keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]);
const vel = (i) => !i ? slope(0) : i === keys.length - 1 ? slope(i - 1) : 2 / (1 / slope(i) + 1 / slope(i - 1));
export const CUES = [[0, 0]];
for (let i = 0; i < keys.length - 1; i++) {
  const [x, y] = keys[i], [e, f] = keys[i + 1], d = e - x, m = vel(i), n = vel(i + 1);
  for (let j = 1; j <= 16; j++) {
    const u = j / 16;
    CUES.push([x + u * d, y + (f - y) * u * u * (3 - 2 * u) + d * u * (1 - u) * ((1 - u) * m - u * n)]);
  }
}

// Column 0 is the long cut (scene time), column 1 the short cut (play time).
// Map in either direction so both cuts land on the same mechanical action.
export function convertTime(time, from) {
  const to = 1 - from;
  for (let i = 1; i < CUES.length; i++) {
    const a = CUES[i - 1], b = CUES[i];
    if (time <= b[from]) {
      const u = (time - a[from]) / (b[from] - a[from]);
      return a[to] + u * (b[to] - a[to]);
    }
  }
  return CUES[CUES.length - 1][to];
}
