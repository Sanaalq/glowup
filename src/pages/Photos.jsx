import { useState } from 'react'
import { Link } from 'react-router-dom'
import { deletePhoto } from '../photos.js'
import { usePhotos, PhotoUpload, PhotoViewer, TAGS, fmtPhoto as fmt } from '../PhotoParts.jsx'
import Icon from '../Icon.jsx'

export default function Photos() {
  const { photos, refresh, error, setError } = usePhotos()
  const [view, setView] = useState(null)
  const [compare, setCompare] = useState([]) // ids, max 2, same tag

  const remove = async (p) => {
    if (!confirm('Delete this photo?')) return
    try { await deletePhoto(p.id) } catch (e) { return setError('Could not delete photo: ' + e.message) }
    setView(null)
    setCompare((c) => c.filter((x) => x !== p.id))
    refresh()
  }

  const pick = (p) => setCompare((c) => {
    if (c.includes(p.id)) return c.filter((x) => x !== p.id)
    const sameTag = c.filter((id) => photos.find((x) => x.id === id)?.tag === p.tag)
    return [...sameTag, p.id].slice(-2)
  })

  const pair = compare.map((id) => photos.find((p) => p.id === id)).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date))

  return (
    <>
      <header className="topbar">
        <Link to="/" className="icon-btn" aria-label="Back to Home"><Icon name="arrow-left" size="22" /></Link>
        <h1>Glow-up photos</h1>
      </header>
      <div className="upload card-flat mint">
        <PhotoUpload onSaved={refresh} setError={setError} />
        {error && <p role="alert" className="error">{error}</p>}
      </div>

      {pair.length === 2 && (
        <section className="compare" aria-label="Compare photos">
          <h2>Compare ({pair[0].tag})</h2>
          <div className="compare-row">
            {pair.map((p) => (
              <figure key={p.id}><img src={p.url} alt={`${p.tag} ${fmt(p.date)}`} /><figcaption>{fmt(p.date)}</figcaption></figure>
            ))}
          </div>
          <button className="pill ghost" onClick={() => setCompare([])}>Close comparison</button>
        </section>
      )}

      {TAGS.map((t) => {
        const list = photos.filter((p) => p.tag === t)
        return (
          <section key={t}>
            <h2>{t} <span className="muted small">({list.length})</span></h2>
            {list.length === 0 ? <p className="muted small">No photos yet.</p> : (
              <>
                <p className="muted small">Tap a photo to view it large. Tick 2 photos to compare.</p>
                <div className="gallery">
                  {list.map((p) => (
                    <div key={p.id} className="thumb">
                      <button className="thumb-img" aria-label={`View ${t} photo, ${fmt(p.date)}`} onClick={() => setView(p)}>
                        <img src={p.url} alt="" />
                      </button>
                      <span className="small">{fmt(p.date)}</span>
                      <label className="small cmp">
                        <input type="checkbox" checked={compare.includes(p.id)} onChange={() => pick(p)} /> Compare
                      </label>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        )
      })}

      <PhotoViewer photo={view} onClose={() => setView(null)} onDelete={remove} />
    </>
  )
}
