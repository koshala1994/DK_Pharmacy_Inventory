import { useEffect, useRef } from 'react'

const rand = (a, b) => a + Math.random() * (b - a)

/* ❄ snowflake icon */
function drawFlake(ctx, r) {
  ctx.lineWidth = Math.max(1, r * 0.18)
  for (let i = 0; i < 3; i++) {
    ctx.rotate(Math.PI / 3)
    ctx.beginPath()
    ctx.moveTo(-r, 0)
    ctx.lineTo(r, 0)
    ctx.stroke()
  }
}

/* Kevum (oil cake) */
function drawKevum(ctx, s) {
  ctx.fillStyle = '#9a5a14'
  ctx.beginPath(); ctx.ellipse(0, 2, s * 1.1, s * 0.75, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#c9822b'
  ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.68, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#e0a04a'
  ctx.beginPath(); ctx.ellipse(0, -s * 0.18, s * 0.45, s * 0.3, 0, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#8a4f10'
  ctx.lineWidth = Math.max(1, s * 0.08)
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath()
    ctx.arc(0, 0, s * (0.6 + i * 0.06), Math.PI * 0.15, Math.PI * 0.85)
    ctx.stroke()
  }
}

/* Kokis */
function drawKokis(ctx, s) {
  ctx.fillStyle = '#c8872e'
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    ctx.beginPath()
    ctx.arc(Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.62, s * 0.4, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#e3a84f'
  ctx.beginPath(); ctx.arc(0, 0, s * 0.7, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#b3721f'
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    ctx.beginPath()
    ctx.arc(Math.cos(a) * s * 0.42, Math.sin(a) * s * 0.42, s * 0.12, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.beginPath(); ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2); ctx.fill()
}

export default function SnowFall({ dots = 90, flakes = 22, treats = 12 }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    let w, h, raf

    const resize = () => {
      w = canvas.width = window.innerWidth
      h = canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const D = Array.from({ length: dots }, () => ({
      x: rand(0, window.innerWidth), y: rand(0, window.innerHeight),
      r: rand(1, 2.6), speed: rand(0.25, 0.9), phase: rand(0, 6.28), alpha: rand(0.5, 1),
    }))

    const F = Array.from({ length: flakes }, () => ({
      x: rand(0, window.innerWidth), y: rand(0, window.innerHeight),
      r: rand(5, 11), speed: rand(0.3, 0.8), phase: rand(0, 6.28),
      rot: rand(0, 6.28), spin: rand(-0.012, 0.012), alpha: rand(0.4, 0.8),
    }))

    const T = Array.from({ length: treats }, (_, i) => ({
      type: i % 2 === 0 ? 'kevum' : 'kokis',
      x: rand(0, window.innerWidth), y: rand(-window.innerHeight, window.innerHeight),
      size: rand(11, 18), speed: rand(0.6, 1.4),
      phase: rand(0, 6.28), rot: rand(0, 6.28), spin: rand(-0.02, 0.02),
    }))

    const draw = () => {
      ctx.clearRect(0, 0, w, h)

      // kuda dots (light background ekatath penenna blue tint)
      for (const p of D) {
        p.y += p.speed
        p.phase += 0.01
        p.x += Math.sin(p.phase) * 0.35
        if (p.y > h + 4) { p.y = -4; p.x = rand(0, w) }
        ctx.shadowColor = 'rgba(0,60,160,0.45)'
        ctx.shadowBlur = 3
        ctx.fillStyle = `rgba(255,255,255,${p.alpha})`
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill()
      }

      // ❄ icons
      ctx.shadowBlur = 0
      for (const f of F) {
        f.y += f.speed
        f.phase += 0.01
        f.x += Math.sin(f.phase) * 0.4
        f.rot += f.spin
        if (f.y > h + 14) { f.y = -14; f.x = rand(0, w) }
        ctx.save()
        ctx.translate(f.x, f.y)
        ctx.rotate(f.rot)
        ctx.strokeStyle = `rgba(120,160,230,${f.alpha})`
        ctx.lineCap = 'round'
        drawFlake(ctx, f.r)
        ctx.restore()
      }

      // kevum / kokis
      ctx.shadowColor = 'rgba(0,0,0,0.25)'
      ctx.shadowBlur = 4
      for (const t of T) {
        t.y += t.speed
        t.phase += 0.015
        t.x += Math.sin(t.phase) * 0.7
        t.rot += t.spin
        if (t.y > h + 30) { t.y = -30; t.x = rand(0, w) }
        ctx.save()
        ctx.translate(t.x, t.y)
        ctx.rotate(t.rot)
        t.type === 'kevum' ? drawKevum(ctx, t.size) : drawKokis(ctx, t.size)
        ctx.restore()
      }
      ctx.shadowBlur = 0

      raf = requestAnimationFrame(draw)
    }
    draw()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [dots, flakes, treats])

  return <canvas ref={ref} className="fixed inset-0 z-[60] pointer-events-none" aria-hidden="true" />
}