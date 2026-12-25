import { subscribeAppliedScrollFrame } from '~/utils/appliedScrollFrame'
import { applyFlowSurfaceLive, flowSurfaceLiveFromMorph } from '~/utils/flowSurfaceLive'
import {
  applyBox,
  applyBoxVisualTransform,
  heroToKadoPlan,
  mixBox,
  resolveCorridorSegment,
  scrollTargetFromCorridor,
  targetsFromScrollProgress,
  updateContinuousProgress,
  type ScrollCorridorRange,
  type SurfaceBox,
} from '~/utils/flowSurfaceMorph'
import { isCoarsePointer, isNarrowViewport } from '~/utils/mobileViewport'

export function usePortfolioSurface(root: Readonly<Ref<HTMLElement | null>>) {
  const scroll = ref(0)
  const split = ref(false)
  const reading = computed(() => split.value ? Math.max(0, Math.min(1, scroll.value - 2)) : 0)
  const progress = computed(() => scroll.value - reading.value)
  const demoReady = ref(false)
  const galleryReady = ref(false)
  let release: (() => void) | undefined

  onMounted(() => {
    const host = root.value!
    const find = (selector: string) => host.querySelector<HTMLElement>(selector)!
    const screen = find('.screen')
    const frame = find('.frame')
    const runway = find('.runway')
    const copy = [find('.skills'), find('.feature'), find('.demo'), find('.showcase')]
    const heading = find('.feature h2')
    const body = find('.feature-body')
    let readingTop = 0
    const media = [find('.interactive'), find('.gallery')]
    const contact = find('.contact')
    const portrait = find('.contact picture')
    let portraitTravel = 0
    const details = find('.contact > div')
    const disposeClip = registerFlowSurfaceClipPathEl(host.querySelector('clipPath path')!)
    const boxes: SurfaceBox[] = []
    const ranges: ScrollCorridorRange[] = []
    const positions: number[] = []
    const overflow: number[] = []
    let mobile = false
    let narrow = false
    let basis: SurfaceBox
    let y = window.scrollY
    let target = 0
    let raf = 0
    let last = 0
    let previousBox: SurfaceBox | undefined
    const clamp = (x: number) => Math.max(0, Math.min(1, x))
    const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - 4 * (1 - x) ** 3)
    const shift = (el: HTMLElement, x: number, top: number) => {
      el.style.transform = 'translate3d(' + x + 'px,' + top + 'px,0)'
    }

    // Rest sizes are independent of the moving crop. In particular OpenSeadragon
    // keeps its viewport (and the player's zoom) during the two flights.
    function measure() {
      const width = screen.clientWidth
      const height = screen.clientHeight
      narrow = isNarrowViewport()
      mobile = narrow || isCoarsePointer()
      const top = parseFloat(getComputedStyle(screen).top)
      const ribbon = Math.min(width * (narrow ? 1.3 : 0.32), height * (narrow ? 0.68 : 0.42))
      const start = runway.getBoundingClientRect().top + window.scrollY - top
      previousBox = undefined
      basis = { top: 0, left: 0, width, height }
      boxes[0] = { ...basis, height: ribbon }
      const space = narrow ? 20 : width * 0.045
      split.value = narrow
      const featureTop = split.value
        ? Math.max(432, height - heading.offsetHeight - space)
        : Math.max(
            Math.min(width * 0.4, height * 0.46),
            Math.max(620, height) - copy[1]!.offsetHeight - space,
          )
      positions[1] = featureTop
      readingTop = Math.max(24, (height - copy[1]!.offsetHeight) / 2)
      const featureHeight = split.value
        ? Math.max(featureTop + heading.offsetHeight, readingTop + copy[1]!.offsetHeight)
        : featureTop + copy[1]!.offsetHeight
      boxes[2] = { ...basis, height: featureHeight + space }
      frame.style.setProperty('--scene-height', featureTop + 'px')
      overflow[1] = Math.max(0, boxes[2].height - height)
      for (const k of [0, 2, 3]) {
        const textHeight = copy[k]!.offsetHeight
        const w = narrow ? width : width * (k === 0 ? 0.47 : 0.51)
        const h = narrow
          ? k === 0
            ? Math.max(145, Math.min(220, height * 0.29, height - textHeight - 24))
            : Math.max(300, height * 0.54, height - textHeight - 24)
          : Math.min(height, w * (k === 2 ? 1 : 1.2))
        const dy = narrow ? 0 : (height - h) / 2
        boxes[k + 1] = { top: dy, left: k === 2 ? width - w : 0, width: w, height: h }
        positions[k] = narrow ? h + 24 : Math.max(0, (height - textHeight) / 2)
        overflow[k] = Math.max(0, positions[k]! + textHeight - height)
        if (k >= 2) {
          const el = media[k - 2]!
          el.style.width = w + 'px'
          el.style.height = h + 'px'
        }
      }
      // Measure at the destination width so the copy never reflows during the reveal.
      contact.style.width = width + 'px'
      // Keep the layout at the compact size, moving the copy with the visible crop.
      portraitTravel = narrow ? Math.max(0, portrait.offsetHeight - details.offsetTop + 24) : 0
      boxes[5] = { ...basis, height: Math.max(height, contact.offsetHeight) }
      overflow[4] = boxes[5].height - height
      // Start as the ribbon clears the viewport bottom, before sticky takes over.
      ranges.length = 0
      let cursor = Math.max(0, start - (height - ribbon))
      for (const [i, id] of ['skills', 'feature', 'demo', 'showcase', 'contact'].entries()) {
        const end = i === 0 ? start + height * 0.38 : cursor + height * [0, 0.86, 0.95, 1, 0.92][i]!
        ranges.push({ id, start: cursor, end })
        cursor = end
        if (i === 1 && split.value) {
          // Keep the surface still while the scene gives way to the story.
          cursor += height * 0.95
          ranges.push({ id: 'reading', start: end, end: cursor })
        }
        if (id === 'contact' && portraitTravel > 0) {
          cursor += height * 0.48
          ranges.push({ id: 'portrait', start: end, end: cursor })
        }
        cursor += overflow[i]!
      }
      runway.style.height = cursor - start + height + 'px'
      y = window.scrollY
      scroll.value = target = scrollTargetFromCorridor(y, ranges)
      paint()
    }

    function reveal(el: HTMLElement, opacity: number, interactiveAt = 0.99) {
      el.style.opacity = String(opacity)
      el.style.visibility = opacity > 0 ? 'visible' : 'hidden'
      el.inert = opacity < interactiveAt
    }

    function paint() {
      const s = progress.value
      const { segmentIndex: i, localT } = resolveCorridorSegment(s, boxes.length - 1)
      const { h, v } = targetsFromScrollProgress(heroToKadoPlan, localT, () => ease)
      const rangeEnd = (k: number) => ranges[split.value && k >= 1 ? k + 1 : k]!.end
      const lift = (k: number) => {
        if (k < 0) return 0
        const end = k === 4 ? ranges[ranges.length - 1]!.end : rangeEnd(k)
        return Math.min(overflow[k]!, Math.max(0, y - end))
      }
      const pose = (k: number) => ({ ...boxes[k]!, top: boxes[k]!.top - lift(k - 1) })
      // Keep the heading below the ribbon until the right column is clear.
      const rise = narrow ? v : ease(clamp((localT - 0.52) / 0.48))
      const vertical = i === 0 ? rise : i === 1 ? h : v
      const finish = clamp(s - 4)
      const expand = finish * finish * (3 - 2 * finish)
      const box =
        i === 4 ? mixBox(pose(4), pose(5), expand, expand) : mixBox(pose(i), pose(i + 1), h, vertical)
      const morph = clamp(s)
      Object.assign(flowSurfaceMask, box, { morph, heroHorizontalMorph: morph })
      applyFlowSurfaceLive(flowSurfaceLiveFromMorph(morph))
      if (
        !previousBox ||
        previousBox.width !== box.width ||
        previousBox.height !== box.height ||
        previousBox.top !== box.top ||
        previousBox.left !== box.left
      ) {
        if (mobile) applyBoxVisualTransform(frame, box, basis)
        else applyBox(frame, box)
        frame.style.setProperty('--crop-h', box.height + 'px')
        flushFlowSurfacePath(box)
        previousBox = box
      }
      if (s > 1.3) demoReady.value = true
      if (s > 2.5) galleryReady.value = true
      copy.forEach((el, k) => {
        const delta = s - k - 1
        if (k === 0 && s < 1) {
          const below = boxes[0]!.height + (narrow ? 24 : 48)
          reveal(el, 1)
          shift(el, 0, below + (positions[0]! - below) * rise)
          return
        }
        const enter = k === 1 && !narrow ? 0.4 : 0.52
        const alpha = delta < 0 ? (1 + delta - enter) / 0.2 : (0.23 - delta) / 0.15
        reveal(el, ease(clamp(alpha)), k === 2 ? 0.5 : 0.99)
        let top = positions[k]! - lift(k) - delta * 100
        if (k === 1) {
          const t = reading.value
          top += (readingTop - positions[k]!) * t
          heading.style.transform = 'scale(' + (1 + 0.2 * t) + ')'
          reveal(body, split.value ? ease(clamp((t - 0.52) / 0.42)) : 1)
        }
        if (k === 1 && alpha > 0) {
          const visible = box.top + box.height - top
          el.style.clipPath = `inset(0 0 max(0px, 100% - ${visible}px) 0)`
        }
        shift(el, 0, narrow && k >= 2 ? Math.max(top, box.top + box.height + 24) : top)
      })
      const cover = ease(clamp((finish - 0.13) / 0.45))
      media.forEach((el, k) => {
        const expanding = k === 1 && finish > 0
        const alpha = expanding ? Number(cover < 1) : ease(clamp(1.5 - Math.abs(s - k - 3) * 2))
        reveal(el, alpha)
        const rest = boxes[k + 3]!
        shift(el, (box.width - rest.width) / 2, (box.height - rest.height) / 2)
        if (expanding && alpha > 0) {
          el.inert = finish >= 0.12
          const scale = Math.max(box.width / rest.width, box.height / rest.height)
          el.style.transform += ' scale(' + scale + ')'
        }
      })
      reveal(contact, cover)
      const appear = ease(clamp((finish - 0.34) / 0.42))
      reveal(details, appear)
      const crop = clamp(s - 5)
      if (narrow) {
        portrait.style.setProperty('--crop', portraitTravel * crop + 'px')
        portrait.style.setProperty('--zoom', String(1 + 0.28 * crop))
      }
      shift(details, 0, 48 * (1 - appear) + portraitTravel * (1 - crop))
    }

    function tick(now: number) {
      raf = 0
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
      last = now
      scroll.value = updateContinuousProgress(scroll.value, target, dt, {
        lag: heroToKadoPlan.lag,
        maxVelocity: target === 0 && progress.value < 1 ? 1.15 : 1.55,
      })
      paint()
      if (scroll.value !== target) raf = requestAnimationFrame(tick)
      else last = 0
    }
    measure()
    const unsubscribe = subscribeAppliedScrollFrame((frame) => {
      y = frame.y
      target = scrollTargetFromCorridor(y, ranges)
      if (!raf && (target || progress.value)) raf = requestAnimationFrame(tick)
    })
    const observer = new ResizeObserver(measure)
    for (const el of [screen, host.previousElementSibling!, ...copy, contact]) observer.observe(el)
    release = () => {
      observer.disconnect()
      unsubscribe()
      cancelAnimationFrame(raf)
      disposeClip()
      resetFlowSurfaceMaskSession()
    }
  })
  onBeforeUnmount(() => release?.())
  return { progress, reading, demoReady, galleryReady }
}
