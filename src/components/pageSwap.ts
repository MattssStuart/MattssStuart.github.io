import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { useLocation } from 'react-router'

// Keep in step with the swap times in Chapter.css
const MOVE_MS = 1100
const LEAVE_MS = 450
const ARRIVE_MS = 1400

export type FlipRef = (key: string) => (element: HTMLElement | null) => void

// The text styles copied onto the stand-in that carries the old title across
const FONT_STYLES = [
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'letterSpacing',
  'lineHeight',
  'textTransform',
] as const

type Font = Pick<CSSStyleDeclaration, (typeof FONT_STYLES)[number]>

type Box = {
  left: number
  top: number
  height: number
}

type Spot = Box & {
  width: number
  color: string
  text: string
  font: Font
}

type Snapshot = {
  spots: Map<string, Spot>
  page: HTMLElement | null
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function fontOf(element: HTMLElement): Font {
  const style = getComputedStyle(element)
  return Object.fromEntries(FONT_STYLES.map((name) => [name, style[name]])) as Font
}

// Notes where every title sits and copies the chapter that is about to leave
function takeSnapshot(targets: Map<string, HTMLElement>, swap: HTMLElement | null): Snapshot {
  const spots = new Map<string, Spot>()
  targets.forEach((element, key) => {
    const rect = element.getBoundingClientRect()
    spots.set(key, {
      left: rect.left + window.scrollX,
      top: rect.top + window.scrollY,
      width: rect.width,
      height: rect.height,
      color: getComputedStyle(element).color,
      text: element.textContent ?? '',
      font: fontOf(element),
    })
  })
  const page = swap?.querySelector(':scope > main')
  return { spots, page: page ? (page.cloneNode(true) as HTMLElement) : null }
}

// Gives the copy its own ids so its form labels do not clash with the new chapter
function prepareLeaving(page: HTMLElement) {
  page.classList.add('is-leaving')
  page.querySelectorAll('[id]').forEach((element) => {
    element.id = `${element.id}-leaving`
  })
}

// Lines up the left edges and middles of two boxes and scales one to the width of the other
function fitTo(from: Box, to: Box, scale: number) {
  const dx = from.left - to.left
  const dy = from.top + from.height / 2 - (to.top + to.height / 2)
  return `translate(${dx}px, ${dy}px) scale(${scale})`
}


const MOVE = { duration: MOVE_MS, easing: 'cubic-bezier(0.33, 0, 0.2, 1)' }

function sameLook(from: Spot, element: HTMLElement) {
  const font = fontOf(element)
  return from.text === element.textContent && FONT_STYLES.every((name) => from.font[name] === font[name])
}

// Slides a link that looks the same from where it was to where it now sits
function slide(element: HTMLElement, from: Spot, to: DOMRect) {
  element.animate([{ transform: fitTo(from, to, 1) }, { transform: 'none' }], MOVE)
}

// Carries the old title across on a stand-in that fades out as the new title fades in
function morph(element: HTMLElement, from: Spot, to: DOMRect) {
  const ghost = document.createElement('span')
  ghost.className = 'flip-ghost'
  ghost.textContent = from.text
  Object.assign(ghost.style, from.font, {
    left: `${from.left}px`,
    top: `${from.top}px`,
    height: `${from.height}px`,
    color: from.color,
  })
  document.body.appendChild(ghost)

  const color = getComputedStyle(element).color
  const ghostMove = ghost.animate(
    [{ transform: 'none' }, { transform: fitTo(to, from, to.width / from.width), color }],
    MOVE,
  )
  ghost.animate([{ opacity: 1 }, { opacity: 1, offset: 0.2 }, { opacity: 0, offset: 0.65 }, { opacity: 0 }], MOVE_MS)
  ghostMove.onfinish = () => ghost.remove()
  ghostMove.oncancel = () => ghost.remove()

  element.animate(
    [{ transform: fitTo(from, to, from.width / to.width), color: from.color }, { transform: 'none', color }],
    MOVE,
  )
  element.animate([{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 0.75 }, { opacity: 1 }], MOVE_MS)
}

// Moves the titles between the header and the chapter opener and fades the old chapter out under the new one
export function usePageSwap() {
  const location = useLocation()
  const path = location.pathname
  const targets = useRef(new Map<string, HTMLElement>())
  const snapshot = useRef<Snapshot | null>(null)
  const swapRef = useRef<HTMLDivElement>(null)
  const leavingRef = useRef<HTMLDivElement>(null)
  const leaveTimer = useRef(0)
  const lastPath = useRef(path)

  // Marks the new chapter as arriving so its content fades in after the old one has gone
  const [shown, setShown] = useState({ path, arriving: false })
  if (shown.path !== path) setShown({ path, arriving: !prefersReducedMotion() })

  useEffect(() => {
    if (!shown.arriving) return
    const timer = window.setTimeout(() => setShown((state) => ({ ...state, arriving: false })), ARRIVE_MS)
    return () => window.clearTimeout(timer)
  }, [shown])

  // Notes where the titles sit before the browser back and forward buttons change page
  useEffect(() => {
    const onPop = () => {
      if (!prefersReducedMotion()) snapshot.current = takeSnapshot(targets.current, swapRef.current)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => () => window.clearTimeout(leaveTimer.current), [])

  useLayoutEffect(() => {
    const taken = snapshot.current
    snapshot.current = null
    const changed = lastPath.current !== path
    lastPath.current = path
    window.scrollTo(0, 0)
    if (!changed || !taken) return

    const leaving = leavingRef.current
    if (leaving && taken.page) {
      prepareLeaving(taken.page)
      leaving.replaceChildren(taken.page)
      window.clearTimeout(leaveTimer.current)
      leaveTimer.current = window.setTimeout(() => leaving.replaceChildren(), LEAVE_MS)
    }

    document.querySelectorAll('.flip-ghost').forEach((ghost) => ghost.remove())
    targets.current.forEach((element, key) => {
      const from = taken.spots.get(key)
      if (!from || !from.width) return
      element.getAnimations().forEach((animation) => animation.cancel())
      const to = element.getBoundingClientRect()
      if (!to.width) return

      if (sameLook(from, element)) slide(element, from, to)
      else morph(element, from, to)
    })
  }, [path])

  const flipRef: FlipRef = (key) => (element) => {
    if (element) targets.current.set(key, element)
    else targets.current.delete(key)
  }

  // Notes where the titles sit before a link changes page
  const onClickCapture = (event: MouseEvent) => {
    if (!(event.target instanceof Element) || !event.target.closest('a[href]') || prefersReducedMotion()) return
    snapshot.current = takeSnapshot(targets.current, swapRef.current)
  }

  return { arriving: shown.arriving, flipRef, swapRef, leavingRef, onClickCapture }
}
