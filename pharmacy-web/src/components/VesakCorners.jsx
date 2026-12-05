export function BoBranch({ width = 100 }) {
  return (
    <img
      src="/bo-branch.gif"
      alt=""
      width={width}
      draggable={false}
      className="fixed top-0 right-0 z-[65] pointer-events-none select-none"
    />
  )
}

export function BuddhaBg({ width = 200, opacity = 0.55 }) {
  return (
    <img
      src="/buddha-bg.png"
      alt=""
      width={width}
      draggable={false}
      className="fixed bottom-0 right-0 z-[5] pointer-events-none select-none"
      style={{ opacity }}
    />
  )
}
export function Stupa({ width = 150 }) {
  return (
    <img
      src="/stupa.png"
      alt=""
      width={width}
      draggable={false}
      className="fixed bottom-0 left-0 z-[5] pointer-events-none select-none"
      style={{ filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.25))' }}
    />
  )
}