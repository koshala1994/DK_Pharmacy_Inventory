import { useEffect, useRef } from 'react'

const rand = (a, b) => a + Math.random() * (b - a)
const load = (src) => { const i = new Image(); i.src = src; return i }

export default function FestiveCanvas({ season }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    let w, h, raf

    const resize = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight }
    resize()
    addEventListener('resize', resize)

    const imgs = {
      flake: load('/snowflake.png'),
      kevum: load('/kevum.png'),
      kokis: load('/kokis.png'),
      asmi: load('/asmi.png'),
      lantern: load('/lantern.png'),
      ghost:  load('/special/ghost.png'),
      ghost2: load('/special/ghost2.png'),
      ghost3: load('/special/ghost3.png'),
    }

    let dots = [], items = []

    if (season === 'snow') {
      dots = Array.from({ length: 80 }, () => ({
        x: rand(0, w), y: rand(0, h), r: rand(1, 2.6),
        speed: rand(0.25, 0.9), phase: rand(0, 6.28), alpha: rand(0.5, 1),
      }))
      items = Array.from({ length: 22 }, () => ({
        type: 'flake', x: rand(0, w), y: rand(0, h), size: rand(14, 30),
        speed: rand(0.3, 0.8), phase: rand(0, 6.28), rot: rand(0, 6.28), spin: rand(-0.012, 0.012),
      }))
    }
    if (season === 'newyear') {
      const kinds = ['kevum', 'kokis', 'asmi']
      items = Array.from({ length: 18 }, (_, i) => ({
        type: kinds[i % 3], x: rand(0, w), y: rand(-h, h), size: rand(32, 52),
        speed: rand(0.6, 1.3), phase: rand(0, 6.28), rot: rand(0, 6.28), spin: rand(-0.02, 0.02),
      }))
    }

    if (season === 'vesak' || season === 'halloween') {
      const kinds = season === 'halloween' ? ['ghost', 'ghost2', 'ghost3'] : ['lantern']
      items = Array.from({ length: 14 }, (_, i) => ({
        type: kinds[i % kinds.length],
        x: rand(0, w),
        y: h + rand(60, h * 1.3),          // pahalin patan gena udata
        size: season === 'halloween' ? rand(60, 90) : rand(32, 52),                // uchchaya (px)
        speed: rand(0.5, 1.1), phase: rand(0, 6.28), rot: 0, spin: 0,
      }))
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)

      for (const p of dots) {
        p.y += p.speed; p.phase += 0.01; p.x += Math.sin(p.phase) * 0.35
        if (p.y > h + 4) { p.y = -4; p.x = rand(0, w) }
        ctx.fillStyle = `rgba(255,255,255,${p.alpha})`
        ctx.shadowColor = 'rgba(0,60,160,0.45)'; ctx.shadowBlur = 3
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill()
      }
      ctx.shadowBlur = 0

      for (const t of items) {
        t.phase += 0.012
        t.x += Math.sin(t.phase) * 0.6
        t.rot += t.spin

        const img = imgs[t.type]
        if (!img) continue                       // safety

        if (t.type === 'lantern' || t.type.startsWith('ghost'))  {              // yatin udata
          t.y -= t.speed
          if (t.y < -150) { t.y = h + rand(60, 200); t.x = rand(0, w) }
          if (img.complete && img.naturalWidth) {
            const ih = t.size, iw = ih * (img.naturalWidth / img.naturalHeight)
            ctx.save()
            ctx.globalAlpha = t.y < 80 ? Math.max(0, t.y / 80) : 1
            ctx.drawImage(img, t.x - iw / 2, t.y - ih / 2, iw, ih)
            ctx.restore()
          }
          continue
        }

        t.y += t.speed                            // watenawa
        if (t.y > h + 60) { t.y = -60; t.x = rand(0, w) }
        if (!img.complete || !img.naturalWidth) continue
        ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.rot)
        ctx.drawImage(img, -t.size / 2, -t.size / 2, t.size, t.size)
        ctx.restore()
      }
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize) }
  }, [season])

  return <canvas ref={ref} className="fixed inset-0 z-[60] pointer-events-none" aria-hidden="true" />
}