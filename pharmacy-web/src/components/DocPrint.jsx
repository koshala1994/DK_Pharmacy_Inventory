import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Printer, X } from 'lucide-react'
import { loadSettings, saveSettings, resolveProfile, isWide, printCss } from '../config/printProfiles'
import PrintSettings from './PrintSettings'

function Row({ l, r, bold }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, fontWeight: bold ? 700 : 400 }}>
      <span>{l}</span><span>{r}</span>
    </div>
  )
}
const Line = () => <div style={{ borderTop: '1px dashed #000', margin: '5px 0' }} />

function DocNarrow({ doc, fs }) {
  return (
    <div style={{ fontFamily: 'monospace', fontSize: fs, color: '#000', lineHeight: 1.35 }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: fs + 4, fontWeight: 700 }}>DK Pharmacy</div>
        <div>{doc.location}</div>
        <div style={{ fontWeight: 700, marginTop: 4 }}>{doc.title}</div>
        <div style={{ fontWeight: 700 }}>{doc.number}</div>
        {doc.status && <div>*** {doc.status} ***</div>}
      </div>
      <Line />
      {[...doc.meta, ...doc.meta2].map(([l, v]) => <Row key={l} l={l} r={v} />)}
      <Line />
      {doc.rows.map((r, i) => (
        <div key={i} style={{ marginBottom: 4 }}>
          <div>{r.narrow.title}</div>
          <Row l={`  ${r.narrow.detail}`} r={r.narrow.amount} />
        </div>
      ))}
      <Line />
      {doc.totals.map(([l, v, b]) => <Row key={l} l={l} r={v} bold={b} />)}
      {doc.notes && (<><Line /><div>Notes: {doc.notes}</div></>)}
      <div style={{ marginTop: 18 }}>
        {doc.signatures.map((s) => (
          <div key={s} style={{ marginTop: 16, borderTop: '1px solid #000', paddingTop: 2 }}>{s}</div>
        ))}
      </div>
    </div>
  )
}

function DocWide({ doc, fs }) {
  const th = { textAlign: 'left', borderBottom: '1px solid #000', padding: '1mm', fontWeight: 700 }
  const td = { padding: '0.8mm 1mm', verticalAlign: 'top' }

  return (
    <div style={{ fontFamily: 'monospace', fontSize: fs, color: '#000', lineHeight: 1.3 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: fs + 5, fontWeight: 700 }}>DK Pharmacy</div>
          <div>{doc.location}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 700 }}>{doc.title}</div>
          <div style={{ fontSize: fs + 2, fontWeight: 700 }}>{doc.number}</div>
          {doc.status && <div style={{ fontWeight: 700 }}>*** {doc.status} ***</div>}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', margin: '2mm 0', borderTop: '1px dashed #000', borderBottom: '1px dashed #000', padding: '1.5mm 0' }}>
        <div>{doc.meta.map(([l, v]) => <div key={l}>{l}: <b>{v}</b></div>)}</div>
        <div style={{ textAlign: 'right' }}>{doc.meta2.map(([l, v]) => <div key={l}>{l}: <b>{v}</b></div>)}</div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead style={{ display: 'table-header-group' }}>
          <tr>
            {doc.columns.map((c) => (
              <th key={c.label} style={{ ...th, textAlign: c.align || 'left' }}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {doc.rows.map((r, i) => (
            <tr key={i} style={{ breakInside: 'avoid' }}>
              {r.cells.map((v, j) => (
                <td key={j} style={{ ...td, textAlign: doc.columns[j].align || 'left' }}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ breakInside: 'avoid' }}>
        <div style={{ borderTop: '1px solid #000', marginTop: '2mm', paddingTop: '1.5mm', display: 'flex', justifyContent: 'space-between' }}>
          <div>{doc.notes ? <>Notes: {doc.notes}</> : null}</div>
          <div style={{ minWidth: '40%' }}>
            {doc.totals.map(([l, v, b]) => <Row key={l} l={l} r={v} bold={b} />)}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '14mm', gap: '6mm' }}>
          {doc.signatures.map((s) => (
            <div key={s} style={{ flex: 1, textAlign: 'center', borderTop: '1px solid #000', paddingTop: '1mm' }}>{s}</div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function DocPrint({ doc, onClose }) {
  const [settings, setSettings] = useState(loadSettings)
  const profile = resolveProfile(settings)
  const wide = isWide(profile)

  const update = (patch) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    saveSettings(next)
  }

  const body = wide
    ? <DocWide doc={doc} fs={profile.fontSize} />
    : <DocNarrow doc={doc} fs={profile.fontSize} />

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
        <div className={`bg-slate-100 rounded-2xl w-full max-h-[94vh] flex flex-col ${wide ? 'max-w-3xl' : 'max-w-sm'}`}>
          <div className="flex items-center justify-between p-3 border-b bg-white rounded-t-2xl">
            <div className="font-bold">{doc.title} · {doc.number}</div>
            <button onClick={onClose}><X /></button>
          </div>

          <PrintSettings settings={settings} onChange={update} />

          <div className="p-4 overflow-y-auto">
            <div className="bg-white shadow rounded p-3 mx-auto"
                 style={{ width: `${profile.contentWidth}mm`, minHeight: profile.kind === 'page' ? `${profile.height - 2 * profile.margin}mm` : undefined }}>
              {body}
            </div>
          </div>

          <div className="flex gap-2 p-3 border-t bg-white rounded-b-2xl">
            <button onClick={() => window.print()}
              className="flex-1 flex items-center justify-center gap-2 bg-[#08A65A] hover:bg-[#067A43] text-white rounded-xl py-2.5 font-semibold">
              <Printer size={18} /> Print
            </button>
            <button onClick={onClose} className="border rounded-xl px-4">Close</button>
          </div>
        </div>
      </div>

      {createPortal(
        <div id="receipt-print">
          <style>{printCss(profile)}</style>
          {body}
        </div>,
        document.body
      )}
    </>
  )
}