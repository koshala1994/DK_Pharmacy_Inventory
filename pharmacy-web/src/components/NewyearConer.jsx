export function Koha({ width = 100 }) {
  return (
    <img
      src="/koha.gif"
      alt=""
      width={width}
      draggable={false}
      className="fixed top-0 right-0 z-[65] pointer-events-none select-none"
    />
  )
}
