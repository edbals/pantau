'use client'

import { useRef, useState, useCallback, useEffect } from 'react'

export type UnitType =
  | 'house' | 'apartment' | 'shophouse' | 'commercial' | 'villa'
  | 'road' | 'common_area' | 'parking' | 'facility' | 'drainage' | 'boundary'

export interface CanvasUnit {
  id: string
  unit_code: string
  unit_type: UnitType
  x: number; y: number; width: number; height: number  // 0-1 normalised
  subcontractor_color?: string
  /** DB ids for the Map Studio assignment modes (saved with the map). */
  subcontractor_id?: string | null
  spk_template_id?: string | null
  supervisor_id?: string | null
  urgency?: 'normal' | 'high' | 'critical'
  progress_pct?: number
  status?: 'not_started' | 'in_progress' | 'pending_review' | 'completed'
  label?: string
  /** id of the matching row in the `units` table, when one exists */
  db_id?: string
}

export type Tool = 'select' | 'draw' | 'delete' | 'grid'

export interface GridRect { x: number; y: number; width: number; height: number }

interface Props {
  units: CanvasUnit[]
  onChange: (units: CanvasUnit[]) => void
  selectedId: string | null
  onSelect: (id: string | null) => void
  tool: Tool
  bgImageUrl?: string
  readOnly?: boolean
  showProgress?: boolean
  onGridRect?: (rect: GridRect) => void  // fired when grid tool finishes drawing
  /** Width ÷ height of the drawing area. Keep it the same everywhere a map is
   *  shown, so units sit in the same place on every page. */
  aspect?: number
}

const TYPE_STYLE: Record<UnitType, { stroke: string; fill: string; dash?: string }> = {
  house:       { stroke: '#60A5FA', fill: 'rgba(59,130,246,0.18)' },
  apartment:   { stroke: '#60A5FA', fill: 'rgba(59,130,246,0.18)' },
  villa:       { stroke: '#60A5FA', fill: 'rgba(59,130,246,0.18)' },
  shophouse:   { stroke: '#FCD34D', fill: 'rgba(245,158,11,0.18)' },
  commercial:  { stroke: '#FCD34D', fill: 'rgba(245,158,11,0.18)' },
  road:        { stroke: '#9CA3AF', fill: 'rgba(107,114,128,0.25)', dash: '4,3' },
  common_area: { stroke: '#34D399', fill: 'rgba(16,185,129,0.20)', dash: '4,3' },
  parking:     { stroke: '#9CA3AF', fill: 'rgba(107,114,128,0.18)', dash: '4,3' },
  facility:    { stroke: '#9CA3AF', fill: 'rgba(107,114,128,0.18)', dash: '4,3' },
  drainage:    { stroke: '#9CA3AF', fill: 'rgba(107,114,128,0.18)', dash: '4,3' },
  boundary:    { stroke: '#9CA3AF', fill: 'transparent', dash: '6,4' },
}

function progressColor(pct: number) {
  if (pct === 0) return 'transparent'
  if (pct < 25) return 'rgba(156,163,175,0.3)'
  if (pct < 50) return 'rgba(45,212,191,0.25)'
  if (pct < 75) return 'rgba(20,184,166,0.35)'
  if (pct < 100) return 'rgba(13,148,136,0.45)'
  return 'rgba(16,185,129,0.6)'
}

let uidCounter = 1
function uid() { return `u_${Date.now()}_${uidCounter++}` }

function nextFreeCode(units: CanvasUnit[]) {
  const used = new Set(units.map(u => u.unit_code))
  let n = units.length + 1
  while (used.has(`U-${String(n).padStart(2, '0')}`)) n++
  return `U-${String(n).padStart(2, '0')}`
}

type Handle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'
type Rect = { x: number; y: number; width: number; height: number }
type Interaction =
  | { kind: 'draw'; startX: number; startY: number }
  | { kind: 'move'; id: string; orig: Rect; sx: number; sy: number }
  | { kind: 'resize'; id: string; handle: Handle; orig: Rect }
  | { kind: 'pan'; sx: number; sy: number; ox: number; oy: number; moved: boolean }

const MIN_SIZE = 0.006 // smallest unit edge, in 0-1 space
const SNAP_PX = 7      // snap distance in screen pixels
const MIN_ZOOM = 0.5
const MAX_ZOOM = 4

const HANDLE_POS: Record<Handle, [number, number]> = {
  nw: [0, 0], n: [0.5, 0], ne: [1, 0], e: [1, 0.5], se: [1, 1], s: [0.5, 1], sw: [0, 1], w: [0, 0.5],
}
const HANDLE_CURSOR: Record<Handle, string> = {
  nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize',
}

export default function MapCanvas({
  units, onChange, selectedId, onSelect, tool, bgImageUrl, readOnly = false, showProgress = false, onGridRect,
  aspect = 16 / 10,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [svgSize, setSvgSize] = useState({ w: 800, h: 600 })
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 })
  const [draft, setDraft] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const [guides, setGuides] = useState<{ vx: number[]; hy: number[] }>({ vx: [], hy: [] })
  const [spaceDown, setSpaceDown] = useState(false)
  const action = useRef<Interaction | null>(null)

  // Always-current copies so window listeners never see stale state.
  const live = useRef({ units, view, svgSize, tool, onChange, onSelect, onGridRect })
  useEffect(() => { live.current = { units, view, svgSize, tool, onChange, onSelect, onGridRect } })

  // Measure the container; letterbox a fixed-ratio drawing area inside it.
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect
      if (width <= 0 || height <= 0) return
      const pad = 16
      const aw = Math.max(1, width - pad * 2)
      const ah = Math.max(1, height - pad * 2)
      const w = Math.min(aw, ah * aspect)
      setSvgSize({ w, h: w / aspect })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [aspect])

  // Space = temporary hand tool (Figma-style).
  useEffect(() => {
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)
    const down = (e: KeyboardEvent) => { if (e.code === 'Space' && !typing(e.target)) { setSpaceDown(true); e.preventDefault() } }
    const up = (e: KeyboardEvent) => { if (e.code === 'Space') setSpaceDown(false) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [])

  const zoomAt = useCallback((factor: number, cx?: number, cy?: number) => {
    setView(v => {
      const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom * factor))
      const px = cx ?? live.current.svgSize.w / 2
      const py = cy ?? live.current.svgSize.h / 2
      const k = zoom / v.zoom
      return { zoom, x: px - (px - v.x) * k, y: py - (py - v.y) * k }
    })
  }, [])
  const fit = useCallback(() => setView({ zoom: 1, x: 0, y: 0 }), [])

  // Wheel / trackpad: pinch or ctrl+wheel zooms at the cursor, plain wheel pans.
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    function onWheel(e: WheelEvent) {
      e.preventDefault()
      const rect = svg!.getBoundingClientRect()
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) >= 50) {
        zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX - rect.left, e.clientY - rect.top)
      } else {
        setView(v => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }))
      }
    }
    svg.addEventListener('wheel', onWheel, { passive: false })
    return () => svg.removeEventListener('wheel', onWheel)
  }, [zoomAt])

  // Screen point (px inside the svg) -> normalised 0-1 map space.
  function toNorm(clientX: number, clientY: number) {
    const rect = svgRef.current!.getBoundingClientRect()
    const { view: v, svgSize: s } = live.current
    return {
      x: ((clientX - rect.left - v.x) / v.zoom) / s.w,
      y: ((clientY - rect.top - v.y) / v.zoom) / s.h,
    }
  }

  // Snap helper: finds the nearest edge/centre of any other unit within SNAP_PX.
  function snapAxis(values: number[], axis: 'x' | 'y', ignoreId: string | null) {
    const { units: us, view: v, svgSize: s } = live.current
    const size = axis === 'x' ? s.w : s.h
    const tol = SNAP_PX / v.zoom / size
    const targets: number[] = [0, 0.5, 1]
    for (const u of us) {
      if (u.id === ignoreId) continue
      const a = axis === 'x' ? u.x : u.y
      const l = axis === 'x' ? u.width : u.height
      targets.push(a, a + l, a + l / 2)
    }
    let best: { d: number; delta: number; at: number } | null = null
    for (const val of values) for (const t of targets) {
      const d = Math.abs(t - val)
      if (d <= tol && (!best || d < best.d)) best = { d, delta: t - val, at: t }
    }
    return best
  }

  // Window-level pointer handlers: work for mouse, pen and touch, and keep
  // tracking when the cursor leaves the svg mid-stroke.
  useEffect(() => {
    function onMove(e: PointerEvent) {
      const a = action.current
      if (!a) return
      const { units: us, onChange: change } = live.current
      const noSnap = e.altKey
      const p = toNorm(e.clientX, e.clientY)

      if (a.kind === 'pan') {
        const dx = e.clientX - a.sx, dy = e.clientY - a.sy
        if (Math.abs(dx) + Math.abs(dy) > 3) a.moved = true
        setView(v => ({ ...v, x: a.ox + dx, y: a.oy + dy }))
        return
      }

      if (a.kind === 'draw') {
        let x = p.x, y = p.y
        const sx = noSnap ? null : snapAxis([x], 'x', null)
        const sy = noSnap ? null : snapAxis([y], 'y', null)
        if (sx) x += sx.delta
        if (sy) y += sy.delta
        setGuides({ vx: sx ? [sx.at] : [], hy: sy ? [sy.at] : [] })
        const { w, h } = live.current.svgSize
        setDraft({
          x: Math.min(a.startX, x) * w, y: Math.min(a.startY, y) * h,
          w: Math.abs(x - a.startX) * w, h: Math.abs(y - a.startY) * h,
        })
        return
      }

      if (a.kind === 'move') {
        const dx = p.x - a.sx, dy = p.y - a.sy
        let nx = a.orig.x + dx, ny = a.orig.y + dy
        const gx: number[] = [], gy: number[] = []
        if (!noSnap) {
          const sx = snapAxis([nx, nx + a.orig.width / 2, nx + a.orig.width], 'x', a.id)
          const sy = snapAxis([ny, ny + a.orig.height / 2, ny + a.orig.height], 'y', a.id)
          if (sx) { nx += sx.delta; gx.push(sx.at) }
          if (sy) { ny += sy.delta; gy.push(sy.at) }
        }
        nx = Math.max(0, Math.min(1 - a.orig.width, nx))
        ny = Math.max(0, Math.min(1 - a.orig.height, ny))
        setGuides({ vx: gx, hy: gy })
        change(us.map(u => (u.id === a.id ? { ...u, x: nx, y: ny } : u)))
        return
      }

      if (a.kind === 'resize') {
        const o = a.orig
        let left = o.x, top = o.y, right = o.x + o.width, bottom = o.y + o.height
        const gx: number[] = [], gy: number[] = []
        let px = p.x, py = p.y
        if (!noSnap) {
          const sx = a.handle.includes('e') || a.handle.includes('w') ? snapAxis([px], 'x', a.id) : null
          const sy = a.handle.includes('n') || a.handle.includes('s') ? snapAxis([py], 'y', a.id) : null
          if (sx) { px += sx.delta; gx.push(sx.at) }
          if (sy) { py += sy.delta; gy.push(sy.at) }
        }
        px = Math.max(0, Math.min(1, px)); py = Math.max(0, Math.min(1, py))
        if (a.handle.includes('w')) left = Math.min(px, right - MIN_SIZE)
        if (a.handle.includes('e')) right = Math.max(px, left + MIN_SIZE)
        if (a.handle.includes('n')) top = Math.min(py, bottom - MIN_SIZE)
        if (a.handle.includes('s')) bottom = Math.max(py, top + MIN_SIZE)
        setGuides({ vx: gx, hy: gy })
        change(us.map(u => (u.id === a.id ? { ...u, x: left, y: top, width: right - left, height: bottom - top } : u)))
      }
    }

    function onUp(e: PointerEvent) {
      const a = action.current
      action.current = null
      setGuides({ vx: [], hy: [] })
      if (!a) return
      const { onChange: change, onSelect: select, units: us, tool: t, onGridRect: grid } = live.current
      if (a.kind === 'pan') {
        if (!a.moved) select(null)   // plain click on empty space deselects
        return
      }
      if (a.kind === 'draw') {
        setDraft(null)
        let p = toNorm(e.clientX, e.clientY)
        if (!e.altKey) {
          const sx = snapAxis([p.x], 'x', null), sy = snapAxis([p.y], 'y', null)
          p = { x: p.x + (sx?.delta ?? 0), y: p.y + (sy?.delta ?? 0) }
        }
        const x0 = Math.max(0, Math.min(1, Math.min(a.startX, p.x)))
        const y0 = Math.max(0, Math.min(1, Math.min(a.startY, p.y)))
        const x1 = Math.max(0, Math.min(1, Math.max(a.startX, p.x)))
        const y1 = Math.max(0, Math.min(1, Math.max(a.startY, p.y)))
        const nw = x1 - x0, nh = y1 - y0
        if (nw > 0.01 && nh > 0.01) {
          if (t === 'grid' && grid) {
            grid({ x: x0, y: y0, width: nw, height: nh })
          } else {
            const newUnit: CanvasUnit = {
              id: uid(), unit_code: nextFreeCode(us),
              unit_type: 'house', x: x0, y: y0, width: nw, height: nh,
            }
            change([...us, newUnit])
            select(newUnit.id)
          }
        }
      }
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [])

  function startPan(e: React.PointerEvent) {
    action.current = { kind: 'pan', sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y, moved: false }
  }

  function handleSvgPointerDown(e: React.PointerEvent) {
    // Middle button, or Space held: always pan (also works read-only)
    if (e.button === 1 || spaceDown) { e.preventDefault(); startPan(e); return }
    if (e.button !== 0) return
    if (tool === 'select' || readOnly) {
      // Drag empty space = pan. Click without moving = deselect.
      startPan(e)
      return
    }
    if (tool === 'draw' || tool === 'grid') {
      e.preventDefault()
      const p = toNorm(e.clientX, e.clientY)
      const sx = e.altKey ? null : snapAxis([p.x], 'x', null)
      const sy = e.altKey ? null : snapAxis([p.y], 'y', null)
      const startX = Math.max(0, Math.min(1, p.x + (sx?.delta ?? 0)))
      const startY = Math.max(0, Math.min(1, p.y + (sy?.delta ?? 0)))
      action.current = { kind: 'draw', startX, startY }
      setDraft({ x: startX * svgSize.w, y: startY * svgSize.h, w: 0, h: 0 })
      onSelect(null)
    }
  }

  function handleUnitPointerDown(e: React.PointerEvent, id: string) {
    if (e.button === 1 || spaceDown) { e.stopPropagation(); e.preventDefault(); startPan(e); return }
    if (readOnly || e.button !== 0) return
    if (tool === 'draw' || tool === 'grid') return // let the svg start a new rectangle
    e.stopPropagation()
    if (tool === 'delete') {
      onChange(units.filter(u => u.id !== id))
      onSelect(null)
      return
    }
    if (tool === 'select') {
      onSelect(id)
      const u = units.find(uu => uu.id === id)!
      const p = toNorm(e.clientX, e.clientY)
      action.current = { kind: 'move', id, orig: { x: u.x, y: u.y, width: u.width, height: u.height }, sx: p.x, sy: p.y }
    }
  }

  function handleResizeDown(e: React.PointerEvent, u: CanvasUnit, handle: Handle) {
    e.stopPropagation()
    if (e.button !== 0) return
    action.current = { kind: 'resize', id: u.id, handle, orig: { x: u.x, y: u.y, width: u.width, height: u.height } }
  }

  return (
    <div ref={containerRef} className="w-full h-full relative flex items-center justify-center"
      style={{ minHeight: 0 }}>
      <svg
        ref={svgRef}
        width={svgSize.w}
        height={svgSize.h}
        style={{
          display: 'block',
          touchAction: 'none',
          cursor: spaceDown ? 'grab' : (tool === 'draw' || tool === 'grid') ? 'crosshair' : tool === 'delete' ? 'not-allowed' : 'default',
          background: 'repeating-linear-gradient(0deg,transparent,transparent 23px,rgba(255,255,255,.02) 24px),repeating-linear-gradient(90deg,transparent,transparent 23px,rgba(255,255,255,.02) 24px)',
          userSelect: 'none',
          outline: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 4,
        }}
        onPointerDown={handleSvgPointerDown}
      >
        <g transform={`translate(${view.x} ${view.y}) scale(${view.zoom})`}>
        {/* Background image — pointer-events:none so it never blocks drawing */}
        {bgImageUrl && (
          <image
            href={bgImageUrl}
            x={0} y={0}
            width={svgSize.w} height={svgSize.h}
            opacity={0.45}
            preserveAspectRatio="xMidYMid meet"
            style={{ pointerEvents: 'none' }}
          />
        )}

        {/* Units */}
        {units.map(u => {
          const px = u.x * svgSize.w
          const py = u.y * svgSize.h
          const pw = u.width * svgSize.w
          const ph = u.height * svgSize.h
          const style = TYPE_STYLE[u.unit_type] ?? TYPE_STYLE.house
          const isSelected = u.id === selectedId
          // Fill: progress color in PM view, otherwise plain type fill (subcon shown as bottom line, not fill)
          const fillColor = showProgress && u.progress_pct !== undefined
            ? progressColor(u.progress_pct)
            : style.fill

          return (
            <g key={u.id}
              style={{ cursor: readOnly ? 'pointer' : tool === 'delete' ? 'not-allowed' : tool === 'select' ? 'move' : 'default' }}
              onPointerDown={e => handleUnitPointerDown(e, u.id)}>
              <title>{u.label && u.label !== u.unit_code ? `${u.unit_code} — ${u.label}` : u.unit_code}</title>

              {/* Unit body */}
              <rect x={px} y={py} width={pw} height={ph}
                fill={fillColor}
                stroke={isSelected ? 'var(--brand)' : style.stroke}
                strokeWidth={isSelected ? 2.5 : 1.5}
                vectorEffect="non-scaling-stroke"
                strokeDasharray={style.dash}
                rx={2}
              />

              {/* Progress fill overlay (PM view) */}
              {showProgress && u.progress_pct !== undefined && u.progress_pct > 0 && (
                <rect x={px + 1} y={py + ph - (ph * u.progress_pct / 100) + 1}
                  width={pw - 2} height={(ph * u.progress_pct / 100) - 2}
                  fill={progressColor(u.progress_pct)} rx={1}
                  style={{ pointerEvents: 'none' }} />
              )}

              {/* TOP LINE — urgency indicator
                  amber = high priority, red = critical
                  Spans full width so it reads as a band when scanning the map */}
              {u.urgency && u.urgency !== 'normal' && (
                <>
                  {u.urgency === 'critical' && (
                    <rect x={px} y={py} width={pw} height={4}
                      fill="#EF4444" opacity={0.9} rx={2}
                      style={{ pointerEvents: 'none' }} />
                  )}
                  {u.urgency === 'high' && (
                    <rect x={px} y={py} width={pw} height={3}
                      fill="#F59E0B" opacity={0.85} rx={2}
                      style={{ pointerEvents: 'none' }} />
                  )}
                </>
              )}

              {/* LEFT LINE — pending review indicator
                  Thin amber stripe on the left edge */}
              {u.status === 'pending_review' && (
                <rect x={px} y={py + 4} width={3} height={ph - 8}
                  fill="#F59E0B" opacity={0.9} rx={1}
                  style={{ pointerEvents: 'none' }} />
              )}

              {/* BOTTOM LINE — subcontractor assignment
                  4px colored band at the bottom edge.
                  Adjacent units with the same subcon visually merge
                  into a continuous strip — the "region" effect. */}
              {u.subcontractor_color && (
                <rect x={px} y={py + ph - 4} width={pw} height={4}
                  fill={u.subcontractor_color} rx={2}
                  style={{ pointerEvents: 'none' }} />
              )}

              {/* Selection resize handles (8, Figma-style) */}
              {isSelected && !readOnly && tool === 'select' && (Object.keys(HANDLE_POS) as Handle[]).map(hd => {
                const [fx, fy] = HANDLE_POS[hd]
                const r = 6 / view.zoom
                return (
                  <rect key={hd}
                    x={px + fx * pw - r} y={py + fy * ph - r} width={r * 2} height={r * 2}
                    rx={r / 3} fill="#fff" stroke="var(--brand)" strokeWidth={1.5}
                    vectorEffect="non-scaling-stroke"
                    style={{ cursor: HANDLE_CURSOR[hd] }}
                    onPointerDown={e => handleResizeDown(e, u, hd)} />
                )
              })}

              {/* Unit code + name */}
              {pw > 14 && ph > 10 && (() => {
                const name = u.label && u.label !== u.unit_code ? u.label : null
                const codeSize = Math.max(7, Math.min(12, pw / 5, ph / (name ? 3 : 2)))
                const nameSize = Math.max(6, codeSize - 2)
                const showName = !!name && ph > codeSize + nameSize + 6 && pw > 28
                const maxChars = Math.max(3, Math.floor(pw / (nameSize * 0.6)))
                const shortName = showName && name!.length > maxChars ? name!.slice(0, maxChars - 1) + '…' : name
                const cy = py + ph / 2
                return (
                  <g style={{ pointerEvents: 'none' }}>
                    <text x={px + pw / 2} y={showName ? cy - 1 : cy + codeSize / 3}
                      textAnchor="middle" fontSize={codeSize}
                      fill="rgba(240,244,255,0.9)" fontWeight="700">
                      {u.unit_code}
                    </text>
                    {showName && (
                      <text x={px + pw / 2} y={cy + nameSize + 1}
                        textAnchor="middle" fontSize={nameSize}
                        fill="rgba(240,244,255,0.6)" fontWeight="500">
                        {shortName}
                      </text>
                    )}
                  </g>
                )
              })()}
            </g>
          )
        })}

        {/* Snap guides */}
        {guides.vx.map((g, i) => (
          <line key={`gx${i}`} x1={g * svgSize.w} x2={g * svgSize.w} y1={0} y2={svgSize.h}
            stroke="#F43F5E" strokeWidth={1} vectorEffect="non-scaling-stroke" style={{ pointerEvents: 'none' }} />
        ))}
        {guides.hy.map((g, i) => (
          <line key={`gy${i}`} y1={g * svgSize.h} y2={g * svgSize.h} x1={0} x2={svgSize.w}
            stroke="#F43F5E" strokeWidth={1} vectorEffect="non-scaling-stroke" style={{ pointerEvents: 'none' }} />
        ))}
        </g>

        {/* Draw draft rectangle (drawn in screen space, so convert through the view) */}
        {draft && draft.w > 2 && draft.h > 2 && (
          <rect x={draft.x * view.zoom + view.x} y={draft.y * view.zoom + view.y} width={draft.w * view.zoom} height={draft.h * view.zoom}
            fill="rgba(124,58,237,0.12)"
            stroke="var(--brand)" strokeWidth={1.5}
            strokeDasharray="6,3" rx={2}
            style={{ pointerEvents: 'none' }}
          />
        )}
      </svg>

      {/* Zoom controls */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-lg p-1 text-[12px]"
        style={{ background: 'var(--bg-1)', border: '1px solid var(--border-md)', color: 'var(--t2)' }}>
        <button type="button" aria-label="Perkecil" className="size-7 rounded hover:bg-white/5" onClick={() => zoomAt(1 / 1.25)}>−</button>
        <span className="w-11 text-center tabular-nums">{Math.round(view.zoom * 100)}%</span>
        <button type="button" aria-label="Perbesar" className="size-7 rounded hover:bg-white/5" onClick={() => zoomAt(1.25)}>+</button>
        <button type="button" className="px-2 h-7 rounded hover:bg-white/5" onClick={fit}>Pas layar</button>
      </div>
    </div>
  )
}
