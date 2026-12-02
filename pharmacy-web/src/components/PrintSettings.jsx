import { BUILTIN, resolveProfile } from '../config/printProfiles'

export default function PrintSettings({ settings, onChange }) {
  const profile = resolveProfile(settings)
  const id = settings.id || 'pos80'
  const custom = id === 'custom'

  return (
    <div className="p-3 border-b bg-white text-sm space-y-2">
      <label className="flex items-center gap-2">
        <span className="text-slate-600 whitespace-nowrap">Paper / printer</span>
        <select className="flex-1 border rounded-lg p-1.5" value={id} onChange={(e) => onChange({ id: e.target.value })}>
          {BUILTIN.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          <option value="custom">Custom size...</option>
        </select>
      </label>

      {custom && (
        <div className="flex gap-3 items-center flex-wrap">
          <label className="flex items-center gap-1">Width
            <input type="number" min="40" max="300" className="w-20 border rounded-lg p-1.5"
                   value={settings.width ?? 140} onChange={(e) => onChange({ width: e.target.value })} /> mm
          </label>
          <label className="flex items-center gap-1">Height
            <input type="number" min="40" max="420" className="w-20 border rounded-lg p-1.5 disabled:bg-slate-100"
                   disabled={!!settings.roll} value={settings.height ?? 140}
                   onChange={(e) => onChange({ height: e.target.value })} /> mm
          </label>
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={!!settings.roll} onChange={(e) => onChange({ roll: e.target.checked })} />
            Continuous roll (auto height)
          </label>
        </div>
      )}

      <div className="text-xs text-slate-500">
        මේ computer එකේ මතක තියාගන්නවා. Print ඔබද්දී එන dialog එකේ printer එක තෝරන්න
        (ඒ printer එකේ paper size එක {profile.width}mm × {profile.height ? `${profile.height}mm` : 'roll'} වෙන්න ඕන).
      </div>
    </div>
  )
}