import { useEffect, useRef } from 'react'
import { calculateScrollbarGeometry } from '../scrollbarGeometry'

export function usePageScrollbar() {
  const trackRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const root = document.documentElement
    let timer = 0
    let frame = 0
    let dragging = false
    let dragOffset = 0
    let thumbHeight = 0
    let maxScroll = 0
    let travel = 0
    let trackTop = 0
    const header = document.querySelector('header')
    const footer = document.querySelector('footer')

    const reveal = () => {
      track.dataset.visible = 'true'
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        if (!dragging) track.dataset.visible = 'false'
      }, 1100)
    }
    const update = () => {
      const geometry = calculateScrollbarGeometry({
        viewportHeight: window.innerHeight,
        pageHeight: root.scrollHeight,
        scrollY: window.scrollY,
        headerBottom: header?.getBoundingClientRect().bottom ?? 0,
        footerTop: footer?.getBoundingClientRect().top ?? window.innerHeight,
      })
      thumbHeight = geometry.thumbHeight
      maxScroll = geometry.maxScroll
      travel = geometry.travel
      trackTop = geometry.trackTop
      const { trackHeight, progress } = geometry
      track.style.top = `${trackTop}px`
      track.style.height = `${trackHeight}px`
      track.hidden = maxScroll === 0
      track.style.setProperty('--thumb-height', `${thumbHeight}px`)
      track.style.setProperty('--thumb-top', `${progress * travel}px`)
      track.setAttribute('aria-valuenow', String(Math.round(progress * 100)))
      frame = 0
    }
    const onScroll = () => {
      reveal()
      if (!frame) frame = requestAnimationFrame(update)
    }
    const scrollToPointer = (clientY: number) => {
      if (travel > 0)
        window.scrollTo({
          top: ((clientY - trackTop - dragOffset) / travel) * maxScroll,
          behavior: 'instant',
        })
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return
      event.preventDefault()
      update()
      dragging = true
      reveal()
      const top = trackTop + (maxScroll ? (window.scrollY / maxScroll) * travel : 0)
      dragOffset =
        event.clientY >= top && event.clientY <= top + thumbHeight
          ? event.clientY - top
          : thumbHeight / 2
      track.setPointerCapture(event.pointerId)
      track.dataset.pointerFocus = 'true'
      track.focus({ preventScroll: true })
      scrollToPointer(event.clientY)
    }
    const onPointerMove = (event: PointerEvent) => {
      if (dragging) scrollToPointer(event.clientY)
    }
    const onPointerUp = () => {
      dragging = false
      reveal()
    }
    const clearPointerFocus = () => {
      delete track.dataset.pointerFocus
    }
    const onKeyDown = (event: KeyboardEvent) => {
      clearPointerFocus()
      const steps: Record<string, number> = {
        ArrowDown: 40,
        ArrowUp: -40,
        PageDown: window.innerHeight * 0.9,
        PageUp: -window.innerHeight * 0.9,
        Home: -root.scrollHeight,
        End: root.scrollHeight,
      }
      if (!(event.key in steps)) return
      event.preventDefault()
      window.scrollBy({ top: steps[event.key], behavior: 'instant' })
      reveal()
    }
    update()
    root.classList.add('overlay-scrollbar-enabled')
    const observer = new ResizeObserver(update)
    observer.observe(document.body)
    if (header) observer.observe(header)
    if (footer) observer.observe(footer)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', update)
    track.addEventListener('pointerdown', onPointerDown)
    track.addEventListener('pointermove', onPointerMove)
    track.addEventListener('lostpointercapture', onPointerUp)
    track.addEventListener('keydown', onKeyDown)
    track.addEventListener('blur', clearPointerFocus)
    return () => {
      root.classList.remove('overlay-scrollbar-enabled')
      observer.disconnect()
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', update)
      track.removeEventListener('pointerdown', onPointerDown)
      track.removeEventListener('pointermove', onPointerMove)
      track.removeEventListener('lostpointercapture', onPointerUp)
      track.removeEventListener('keydown', onKeyDown)
      track.removeEventListener('blur', clearPointerFocus)
    }
  }, [])

  return trackRef
}
