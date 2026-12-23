const NS = 'http://www.w3.org/2000/svg'

export function el(name, attrs = {}, parent) {
  const node = document.createElementNS(NS, name)
  for (const [key, value] of Object.entries(attrs)) {
    if (value != null) node.setAttribute(key, value)
  }
  if (parent) parent.appendChild(node)
  return node
}

export function taperedPolygon(a, b, w0, w1) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  const p = [
    [a.x + nx * w0, a.y + ny * w0],
    [b.x + nx * w1, b.y + ny * w1],
    [b.x - nx * w1, b.y - ny * w1],
    [a.x - nx * w0, a.y - ny * w0],
  ]
  return `M ${p[0][0].toFixed(2)} ${p[0][1].toFixed(2)} L ${p[1][0].toFixed(2)} ${p[1][1].toFixed(2)} L ${p[2][0].toFixed(2)} ${p[2][1].toFixed(2)} L ${p[3][0].toFixed(2)} ${p[3][1].toFixed(2)} Z`
}

export function arcPath(cx, cy, r, a0, a1) {
  const x0 = cx + Math.cos(a0) * r
  const y0 = cy + Math.sin(a0) * r
  const x1 = cx + Math.cos(a1) * r
  const y1 = cy + Math.sin(a1) * r
  const delta = a1 - a0
  const large = Math.abs(delta) > Math.PI ? 1 : 0
  const sweep = delta > 0 ? 1 : 0
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} ${sweep} ${x1.toFixed(2)} ${y1.toFixed(2)}`
}

export function setLine(node, a, b) {
  node.setAttribute('x1', a.x.toFixed(2))
  node.setAttribute('y1', a.y.toFixed(2))
  node.setAttribute('x2', b.x.toFixed(2))
  node.setAttribute('y2', b.y.toFixed(2))
}
