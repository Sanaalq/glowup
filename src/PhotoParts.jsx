import { useEffect, useState, useCallback, useRef } from 'react'
import { addPhoto, listPhotos } from './photos.js'
import Icon from './Icon.jsx'

export const TAGS = ['Face', 'Body']
export const fmtPhoto = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

// Loads all photos once (plus on refresh) with object URLs, revoked on refresh/unmount.
export function usePhotos() {
  const [photos, setPhotos] = useState([])
  const [error, setError] = useState('')
  const urls = useRef([])
  const revoke = () => { urls.current.forEach((u) => URL.revokeObjectURL(u)); urls.current = [] }

  const refresh = useCallback(async () => {
    try {
      const list = (await listPhotos()).map((p) => ({ ...p, url: URL.createObjectURL(p.blob) }))
      revoke()
      urls.current = list.map((p) => p.url)
      setPhotos(list)
    } catch (e) { setError('Could not load photos: ' + e.message) }
  }, [])

  useEffect(() => { refresh(); return revoke }, [refresh])
  return { photos, refresh, error, setError }
}

export function PhotoUpload({ onSaved, setError }) {
  const [tag, setTag] = useState(TAGS[0])
  const upload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return setError('Please choose an image file.')
    try { await addPhoto(tag, file); setError(''); onSaved() } catch (err) { setError('Could not save photo: ' + err.message) }
  }
  return (
    <>
      <fieldset className="chips">
        <legend>Photo type</legend>
        {TAGS.map((t) => (
          <label key={t} className={'chip ' + (tag === t ? 'on' : '')}>
            <input type="radio" name="photo-tag" checked={tag === t} onChange={() => setTag(t)} /> {t}
          </label>
        ))}
      </fieldset>
      <label className="pill file-btn">
        <Icon name="camera" />Upload {tag.toLowerCase()} photo
        <input type="file" accept="image/*" capture="user" onChange={upload} className="sr-only" />
      </label>
    </>
  )
}

export function Thumbs({ list, onOpen }) {
  return (
    <div className="gallery">
      {list.map((p) => (
        <button key={p.id} className="thumb-img" aria-label={`View ${p.tag} photo, ${fmtPhoto(p.date)}`} onClick={() => onOpen(p)}>
          <img src={p.url} alt="" />
        </button>
      ))}
    </div>
  )
}

export function PhotoViewer({ photo, onClose, onDelete }) {
  if (!photo) return null
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="viewer" role="dialog" aria-label="Photo" onClick={(e) => e.stopPropagation()}>
        <img src={photo.url} alt={`${photo.tag} ${fmtPhoto(photo.date)}`} />
        <p>{photo.tag} • {fmtPhoto(photo.date)}</p>
        <div className="row">
          <button className="pill ghost" onClick={onClose}>Close</button>
          {onDelete && <button className="pill danger" onClick={() => onDelete(photo)}>Delete</button>}
        </div>
      </div>
    </div>
  )
}
