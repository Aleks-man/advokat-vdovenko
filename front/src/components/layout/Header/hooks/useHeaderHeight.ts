import { useLayoutEffect, useRef } from 'react'

export function useHeaderHeight(compact: boolean) {
  const spaceRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const space = spaceRef.current
    const header = space?.querySelector<HTMLElement>('header')
    const brand = header?.querySelector<HTMLElement>('.brand')
    if (!space || !header || !brand) return

    let frame = 0
    const navigation = header.querySelector<HTMLElement>('.navigation')
    const update = () => {
      const navigationHeight = window.matchMedia('(min-width: 721px)').matches
        ? (navigation?.getBoundingClientRect().height ?? 0)
        : 0
      const contentHeight = Math.ceil(
        Math.max(brand.getBoundingClientRect().height, navigationHeight),
      )
      header.style.setProperty('--header-content-height', contentHeight + 'px')
      const minimumRowHeight = parseFloat(
        getComputedStyle(header).getPropertyValue('--header-base-height'),
      )
      document.documentElement.style.setProperty(
        '--header-scroll-offset',
        Math.max(88, Math.max(minimumRowHeight, contentHeight) + 20) + 'px',
      )
      if (!compact) {
        const minimumHeight = parseFloat(
          getComputedStyle(space).getPropertyValue('--header-height'),
        )
        space.style.setProperty(
          '--header-expanded-height',
          Math.max(minimumHeight, contentHeight) + 'px',
        )
      }
    }

    update()
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    })
    observer.observe(brand)
    if (navigation) observer.observe(navigation)
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      document.documentElement.style.removeProperty('--header-scroll-offset')
      window.removeEventListener('resize', update)
    }
  }, [compact])

  return spaceRef
}
