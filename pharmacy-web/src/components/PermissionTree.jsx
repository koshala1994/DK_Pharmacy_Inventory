import { useEffect, useRef, useState } from 'react'

function TriCheck({ checked, indeterminate, onChange, label, bold }) {
  const ref = useRef()
  useEffect(() => { if (ref.current) ref.current.indeterminate = indeterminate }, [indeterminate])
  return (
    <label className={`flex items-center gap-2 cursor-pointer ${bold ? 'font-semibold' : ''}`}>
      <input ref={ref} type="checkbox" checked={checked} onChange={onChange} className="w-4 h-4" />
      <span>{label}</span>
    </label>
  )
}

// tree: GET /permissions/tree   value: string[]   onChange(string[])
export default function PermissionTree({ tree, value, onChange, disabled, defaultOpen = false }) {
  const selected = new Set(value)
  const [open, setOpen] = useState({})

  // tree එක load වුණාම (async) defaultOpen නම් ඔක්කොම expand කරනවා
  useEffect(() => {
    if (defaultOpen) setOpen(Object.fromEntries(tree.map((m) => [m.key, true])))
  }, [tree, defaultOpen])

  const setAll = (v) => setOpen(Object.fromEntries(tree.map((m) => [m.key, v])))

  const toggleMany = (names, on) => {
    const next = new Set(selected)
    names.forEach((n) => (on ? next.add(n) : next.delete(n)))
    onChange([...next])
  }
  const stat = (names) => {
    const c = names.filter((n) => selected.has(n)).length
    return { all: c === names.length && c > 0, some: c > 0 && c < names.length }
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-3 text-sm">
        <button type="button" onClick={() => setAll(true)} className="text-blue-600">Expand all</button>
        <button type="button" onClick={() => setAll(false)} className="text-blue-600">Collapse all</button>
        <span className="ml-auto text-slate-500">{value.length} selected</span>
      </div>

      <div className={`space-y-2 ${disabled ? 'opacity-60 pointer-events-none' : ''}`}>
        {tree.map((mod) => {
          const modNames = mod.groups.flatMap((g) => g.actions.map((a) => a.name))
          const ms = stat(modNames)
          return (
            <div key={mod.key} className="border rounded-lg bg-white">
              <div className="flex items-center justify-between p-3">
                <TriCheck bold label={mod.label} checked={ms.all} indeterminate={ms.some}
                          onChange={(e) => toggleMany(modNames, e.target.checked)} />
                <button type="button" className="text-sm text-blue-600"
                        onClick={() => setOpen({ ...open, [mod.key]: !open[mod.key] })}>
                  {open[mod.key] ? 'Hide' : 'Show'} ({modNames.filter((n) => selected.has(n)).length}/{modNames.length})
                </button>
              </div>

              {open[mod.key] && (
                <div className="border-t p-3 pl-8 space-y-3">
                  {mod.groups.map((g) => {
                    const gNames = g.actions.map((a) => a.name)
                    const gs = stat(gNames)
                    return (
                      <div key={g.key}>
                        <TriCheck bold label={g.label} checked={gs.all} indeterminate={gs.some}
                                  onChange={(e) => toggleMany(gNames, e.target.checked)} />
                        <div className="pl-6 mt-1 grid grid-cols-1 sm:grid-cols-2 gap-1 text-sm">
                          {g.actions.map((a) => (
                            <TriCheck key={a.name} label={a.label} checked={selected.has(a.name)}
                                      indeterminate={false}
                                      onChange={(e) => toggleMany([a.name], e.target.checked)} />
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}