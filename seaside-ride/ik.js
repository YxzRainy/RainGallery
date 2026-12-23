function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v))
}

/** Two-bone reach. `bend` picks which side of the hip–foot line the joint sits on. */
export function solveTwoBone(hip, foot, l1, l2, bend) {
  let dx = foot.x - hip.x
  let dy = foot.y - hip.y
  let dist = Math.hypot(dx, dy)
  const max = l1 + l2 - 0.2
  const min = Math.abs(l1 - l2) + 0.2
  if (dist < 1e-4) dist = 1e-4
  if (dist > max) {
    const s = max / dist
    dx *= s
    dy *= s
    dist = max
  } else if (dist < min) {
    const s = min / dist
    dx *= s
    dy *= s
    dist = min
  }
  const angle = Math.atan2(dy, dx)
  const cosA = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1)
  const knee = Math.acos(cosA)
  const a = angle + bend * knee
  return {
    x: hip.x + Math.cos(a) * l1,
    y: hip.y + Math.sin(a) * l1,
  }
}
