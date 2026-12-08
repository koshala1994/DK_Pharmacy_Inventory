import { useEffect, useRef } from 'react'

const rand = (a, b) => a + Math.random() * (b - a)
const clamp = (v, m) => Math.max(-m, Math.min(m, v))

const FLYERS = [
  { src: '/witch.gif',  size: 100, tilt: true,  wobble: 6 },
  { src: '/ghost.png',  size: 100, tilt: false, wobble: 34 },
  { src: '/witch.gif',  size: 100, tilt: true,  wobble: 6 },
  { src: '/ghost2.png', size: 80, tilt: false, wobble: 34 },
  { src: '/witch.gif',  size: 100, tilt: true,  wobble: 6 },
  { src: '/ghost3.png', size: 80, tilt: false, wobble: 34 },
]
const FIRST_DELAY = 3000
const GAP = [20000, 60000]
const DURATION = [8000, 18000]

export default function WitchFlyBy() {
  const ref = useRef(null)

  useEffect(() => {
    let timer, anim, last = -1, n = 0, dead = false

    const point = (edge, w, h, m) => {
      if (edge === 0) return [-m, rand(0.1 * h, 0.9 * h)]
      if (edge === 1) return [w + m, rand(0.1 * h, 0.9 * h)]
      if (edge === 2) return [rand(0.1 * w, 0.9 * w), -m]
      return [rand(0.1 * w, 0.9 * w), h + m]
    }

    const fly = () => {
      const el = ref.current
      if (dead || !el) return
      const f = FLYERS[n % FLYERS.length]; n++
      const size = f.size
      el.src = f.src
      el.style.width = size + 'px'

      const w = window.innerWidth, h = window.innerHeight
      let a; do { a = Math.floor(rand(0, 4)) } while (a === last)
      let b; do { b = Math.floor(rand(0, 4)) } while (b === a)
      last = a
      const [x0, y0] = point(a, w, h, size)
      const [x1, y1] = point(b, w, h, size)
      const dx = x1 - x0, dy = y1 - y0
      const len = Math.hypot(dx, dy) || 1
      const nx = -dy / len, ny = dx / len

      let flip = 1, rot = 0
      if (f.tilt) {
        flip = dx > 0 ? -1 : 1
        rot = clamp((dx < 0 ? -1 : 1) * Math.atan2(dy, Math.abs(dx)), 0.6)
      }

      const steps = 40
      const frames = Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps
        const off = Math.sin(t * Math.PI * 6) * f.wobble
        const x = x0 + dx * t + nx * off
        const y = y0 + dy * t + ny * off
        return { transform: `translate(${x - size / 2}px, ${y - size / 2}px) rotate(${rot}rad) scaleX(${flip})` }
      })

      el.style.opacity = 1
      anim = el.animate(frames, { duration: rand(DURATION[0], DURATION[1]), easing: 'linear', fill: 'forwards' })
      anim.onfinish = () => {
        el.style.opacity = 0
        timer = setTimeout(fly, rand(GAP[0], GAP[1]))
      }
    }

    timer = setTimeout(fly, FIRST_DELAY)
    return () => { dead = true; clearTimeout(timer); anim && anim.cancel() }
  }, [])

  return (
    <img ref={ref} alt="" draggable={false}
      style={{ opacity: 0 }}
      className="fixed top-0 left-0 z-[64] pointer-events-none select-none" />
  )
}