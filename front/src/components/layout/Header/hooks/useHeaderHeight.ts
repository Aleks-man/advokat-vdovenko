import { useLayoutEffect, useRef } from 'react'

export function useHeaderHeight(compact: boolean) {
  const spaceRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const space = spaceRef.current
    const header = space?.querySelector<HTMLElement>('header')
    const brand = header?.querySelector<HTMLElement>('.brand')
    if (!space || !header || !brand) return

    const navigation = header.querySelector<HTMLElement>('.navigation')
    const update = () => {
      const navigationHeight = window.matchMedia('(min-width: 721px)').matches
        ? (navigation?.getBoundingClientRect().height ?? 0)
        : 0
      const contentHeight = Math.ceil(
        Math.max(brand.getBoundingClientRect().height, navigationHeight),
      )
      header.style.setProperty('--header-content-height', contentHeight + 'px')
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
    const observer = new ResizeObserver(update)
    observer.observe(brand)
    if (navigation) observer.observe(navigation)
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [compact])

  return spaceRef
}
