export class Spring {
  constructor(k, damp, x = 0) {
    this.k = k
    this.damp = damp
    this.x = x
    this.v = 0
  }

  sync(target) {
    this.x = target
    this.v = 0
    return this.x
  }

  step(target, dt) {
    const a = (target - this.x) * this.k - this.v * this.damp
    this.v += a * dt
    const maxV = 280
    if (this.v > maxV) this.v = maxV
    if (this.v < -maxV) this.v = -maxV
    this.x += this.v * dt
    return this.x
  }
}
