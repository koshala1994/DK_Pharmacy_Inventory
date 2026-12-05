import { useEffect, useRef, useState } from 'react'

const MIN_GAP_S = 30
const MAX_GAP_S = 90
const FIRST_MS = 3000

const rand = (a, b) => a + Math.random() * (b - a)

// edge: 0 = ihala, 1 = dakuna, 2 = pahala, 3 = wama
function pointOn(edge, w, h, pad) {
  if (edge === 0) return { x: rand(0, w), y: -pad }
  if (edge === 1) return { x: w + pad, y: rand(0, h) }
  if (edge === 2) return { x: rand(0, w), y: h + pad }
  return { x: -pad, y: rand(0, h) }
}

export default function SantaFlyBy({ src = '/santa.gif' }) {
  const imgRef = useRef(null)
  const lastEdge = useRef(-1)
  const [size, setSize] = useState(150)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let timer, anim, alive = true

    const fly = () => {
      const el = imgRef.current
      if (!el || !alive) return

      const w = window.innerWidth
      const h = window.innerHeight
      const s = Math.round(rand(110, 210))
      const pad = s + 40

      // patan gannaa diga: kalin ekata wada wenas ekak
      let a
      do { a = Math.floor(rand(0, 4)) } while (a === lastEdge.current)
      lastEdge.current = a

      // yana diga: patan gaththa dige wenas ekak (opposite / adjacent)
      const others = [0, 1, 2, 3].filter((e) => e !== a)
      const b = others[Math.floor(rand(0, others.length))]

      const p1 = pointOn(a, w, h, pad)
      const p2 = pointOn(b, w, h, pad)
      const dx = p2.x - p1.x
      const dy = p2.y - p1.y

      // yana dike balala flip + hela wenawa (idiri pitipassa nowenna, ±35° wita seema)
      const flip = dx >= 0 ? 1 : -1
      const ang = Math.atan2(dy, dx)
      let rot = flip === 1 ? ang : ang - Math.PI
      while (rot > Math.PI) rot -= 2 * Math.PI
      while (rot < -Math.PI) rot += 2 * Math.PI
      rot = Math.max(-0.6, Math.min(0.6, rot))

      const dist = Math.hypot(dx, dy)
      const dur = Math.max(8000, Math.min(20000, (dist / rand(90, 160)) * 1000))

      const t = (p) => `translate(${p.x}px, ${p.y}px) rotate(${rot}rad) scaleX(${flip})`

      setSize(s)
      setVisible(true)
      anim = el.animate([{ transform: t(p1) }, { transform: t(p2) }], {
        duration: dur, easing: 'linear', fill: 'forwards',
      })
      anim.onfinish = () => {
        setVisible(false)
        if (alive) timer = setTimeout(fly, rand(MIN_GAP_S, MAX_GAP_S) * 1000)
      }
    }

    timer = setTimeout(fly, FIRST_MS)
    return () => { alive = false; clearTimeout(timer); anim?.cancel() }
  }, [])

  return (
    <img
      ref={imgRef}
      src={src}
      alt=""
      width={size}
      draggable={false}
      className="fixed left-0 top-0 z-[70] pointer-events-none select-none"
      style={{ visibility: visible ? 'visible' : 'hidden', transform: 'translate(-600px,-600px)' }}
    />
  )
}