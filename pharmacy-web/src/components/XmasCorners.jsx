export function Bells({ width = 80 }) {
  return (
    <img
      src="/bells.gif"
      alt=""
      width={width}
      draggable={false}
      className="fixed top-0 right-0 z-[65] pointer-events-none select-none"
    />
  )
}
export function Snowman({ width = 100 }) {
  return (
    <img
      src="/snowman.png"
      alt=""
      width={width}
      draggable={false}
      className="fixed bottom-0 left-0 z-[5] pointer-events-none select-none"
      style={{ filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.25))' }}
    />
  )
}