import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import './Crossfade.css'

// Keep in step with the fade, slide and resize times in Crossfade.css
const SWAP_MS = 1150
const RESIZE = { duration: 900, easing: 'cubic-bezier(0.33, 0, 0.2, 1)' }

type Shown = {
  id: string
  index: number
  node: ReactNode
}

type CrossfadeProps = {
  id: string
  index?: number
  slide?: boolean
  children: ReactNode
}

// Exact size including fractions of a pixel, so text that just fits on one line does not wrap
function sizeOf(element: HTMLElement) {
  const rect = element.getBoundingClientRect()
  return { width: rect.width, height: rect.height }
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Swaps old content for new, by fading or by sliding sideways, while the box eases to the new size
function Crossfade({ id, index = 0, slide = false, children }: CrossfadeProps) {
  const [shown, setShown] = useState<Shown>({ id, index, node: children })
  const [leaving, setLeaving] = useState<Shown | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const leavingBox = useRef<HTMLDivElement>(null)
  const currentBox = useRef<HTMLDivElement>(null)
  const lastSize = useRef({ width: 0, height: 0 })
  const swapping = useRef(false)

  if (id !== shown.id) {
    setShown({ id, index, node: children })
    setLeaving(prefersReducedMotion() ? null : shown)
  }

  // Remembers the size of the box at rest so a swap knows where to start from
  useEffect(() => {
    const element = box.current
    if (!element) return
    const remember = () => {
      if (!swapping.current) lastSize.current = sizeOf(element)
    }
    remember()
    const observer = new ResizeObserver(remember)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // Holds both contents at their own widths and eases the box from the old size to the new one
  useLayoutEffect(() => {
    const element = box.current
    const old = leavingBox.current
    const current = currentBox.current
    if (!leaving || !element || !old || !current) return

    swapping.current = true
    const from = lastSize.current
    const to = sizeOf(element)
    old.style.width = `${from.width}px`
    current.style.width = `${to.width}px`
    // Slides far enough that neither content is still showing inside the wider of the two sizes
    element.style.setProperty('--slide', `${Math.max(from.width, to.width) + 48}px`)
    const resize = element.animate(
      [
        { width: `${from.width}px`, height: `${from.height}px` },
        { width: `${to.width}px`, height: `${to.height}px` },
      ],
      RESIZE,
    )

    return () => {
      resize.cancel()
      current.style.width = ''
      element.style.removeProperty('--slide')
      swapping.current = false
    }
  }, [leaving])

  useEffect(() => {
    if (!leaving) return
    const timer = window.setTimeout(() => setLeaving(null), SWAP_MS)
    return () => window.clearTimeout(timer)
  }, [leaving])

  const classes = ['crossfade']
  if (slide) classes.push('is-slide')
  if (leaving) classes.push('is-swapping')
  const direction = leaving && index < leaving.index ? -1 : 1

  return (
    <div ref={box} className={classes.join(' ')} style={{ '--direction': direction } as CSSProperties}>
      {leaving ? (
        <div key={leaving.id} ref={leavingBox} className="crossfade-leave" aria-hidden="true" inert>
          {leaving.node}
        </div>
      ) : null}
      <div key={id} ref={currentBox} className={leaving ? 'crossfade-arrive' : undefined}>
        {children}
      </div>
    </div>
  )
}

export default Crossfade
