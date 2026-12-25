<script setup lang="ts">
import type { Component } from 'vue'

const props = defineProps<{
  progress: number
  reading: number
  steps: [label: string, description: string, visual: string | Component][]
}>()
const canvas = useTemplateRef('canvas')
const paused = ref(false)
const interactive = computed(() => props.progress >= 1.85 && props.progress <= 2.1 && props.reading < 0.45)
const current = ref(0)
const next = computed(() => (current.value + 1) % props.steps.length)
const compact = ref(false)
const running = ref(false)
const hovered = ref(false)
const focused = ref(false)
const tipId = useId()
let transition = 1
function advance() {
  if (transition === 1) current.value = next.value
}
watch([current, running, interactive, hovered, focused], (_, __, onCleanup) => {
  if (!running.value || !interactive.value || hovered.value || focused.value) return
  const timer = window.setTimeout(advance, 7000)
  onCleanup(() => window.clearTimeout(timer))
})
function hoverStep(event: PointerEvent, index: number) {
  if (event.pointerType !== 'mouse' || compact.value) return
  hovered.value = true
  current.value = index
}
function focusStep(event: FocusEvent, index: number) {
  if (!(event.target instanceof Element && event.target.matches(':focus-visible'))) return
  focused.value = true
  if (!compact.value) current.value = index
}
function selectStep(index: number) {
  if (!compact.value) current.value = index
  else if (index === next.value) advance()
}
watch(interactive, () => {
  hovered.value = focused.value = false
})
const bleed = 56 // Match FlowSurface edge overscan
let cleanup: (() => void) | undefined

onMounted(() => {
  const el = canvas.value!
  const ctx = el.getContext('2d')
  if (!ctx) return
  const nodes = el.parentElement!.querySelectorAll<HTMLButtonElement>('.wave-step')
  // Retarget from the rendered weights even when the pointer crosses several steps.
  const weights = Array.from(nodes, (_, i) => Number(i === current.value))
  let from = weights.slice()
  const stopSelection = watch(current, () => {
    from = weights.slice()
    transition = running.value ? 0 : 1
    if (!running.value) draw()
  })
  const materials = ['black-gloss', 'white-soft'].map((name) => {
    const img = new Image()
    img.src = '/textures/hero-matcap-' + name + '.webp'
    return img
  })
  let w = 0,
    h = 0,
    phase = 0,
    raf = 0,
    last = 0,
    visible = false
  const { sin, cos, PI } = Math
  const mix = (a: number, b: number, k: number) => a + (b - a) * k

  const query = window.matchMedia('(max-width: 767px)')
  const steps = el.parentElement!.querySelector<HTMLElement>('.steps')!
  let sceneHeight = 0
  function draw() {
    if (!ctx || !w || !h) return
    compact.value = query.matches
    const turn = Math.min(1, props.progress)
    const p = Math.min(1, Math.max(0, (props.progress - 1) / (compact.value ? 0.85 : 1)))
    const narrow = compact.value
    const t = transition * transition * (3 - 2 * transition)
    const scene = Math.min(h, sceneHeight || h)
    const band = narrow ? Math.min(290, h) : h
    const vertical = narrow ? 0 : Math.sin((turn * Math.PI) / 2) * (1 - p)
    const count = narrow ? 13 : 23
    // Rotate into the tall skills panel. On phones bend the ribbon into an
    // arch instead, leaving the full width for the copy below it.
    const wave = (u: number) => sin(u * 7.8 - phase)
    const arch = (u: number) => 0.66 - 0.34 * sin(PI * u) + 0.1 * wave(u)
    const x = (u: number) => w * mix(u, 0.5 + 0.235 * wave(u), vertical)
    const y = (u: number) => {
      const idle = 0.5 + 0.255 * wave(u)
      if (narrow) return mix(h * mix(idle, arch(u), turn), scene * (0.235 + 0.037 * wave(u)), p)
      return h * mix(mix(idle, u, vertical), 0.14 + 0.28 * (0.5 - 0.5 * cos(PI * u)) + 0.037 * wave(u), p)
    }
    ctx.clearRect(-bleed, -bleed, w + bleed * 2, h + bleed * 2)
    // Continue both tails along their tangents through the moving mask.
    const reach = Math.hypot(w, h) + bleed * 2
    const angle = (vertical * PI) / 2
    const n = Math.ceil(Math.max(w, band) / 6)
    for (let j = 0; j < count; j++) {
      const s = (j / (count - 1)) * 2 - 1
      ctx.strokeStyle = 'rgba(249,248,236,' + (0.3 + 0.35 * (1 - Math.abs(s))) + ')'
      ctx.beginPath()
      let prevX = 0,
        prevY = 0
      const tangent = n * 0.045
      for (let i = 0; i <= n; i++) {
        const u = i / n
        const offset =
          mix(band, w, vertical) *
          sin((u - 0.125) * 4 * PI) *
          (s * 0.08 + 0.064 * cos(phase * 1.55 - 12 * u + s * 4)) *
          (1 - p * 0.54)
        const px = x(u) + vertical * offset
        const py = y(u) + (1 - vertical) * offset
        if (i === 1) {
          ctx.moveTo(prevX - reach * cos(angle), prevY - reach * sin(angle))
          ctx.quadraticCurveTo(prevX + tangent * (prevX - px), prevY + tangent * (prevY - py), prevX, prevY)
        }
        if (i) ctx.lineTo(px, py)
        if (i === n) {
          ctx.quadraticCurveTo(
            px + tangent * (px - prevX),
            py + tangent * (py - prevY),
            px + reach * cos(angle),
            py + reach * sin(angle),
          )
        }
        prevX = px
        prevY = py
      }
      ctx.stroke()
    }
    nodes.forEach((node, i) => {
      const slot = (i - current.value + nodes.length) % nodes.length
      const position = slot === nodes.length - 1 ? -1 : slot
      const base = (i + 0.5) / nodes.length
      const u = narrow ? mix(base, 0.27 + (position + 1 - t) * 0.46, p) : base
      const weight = mix(from[i]!, Number(i === current.value), t)
      weights[i] = weight
      const gloss = mix(Number(i === 0), weight, p)
      const cx = x(u),
        cy = y(u)
      const radius = mix(
        Math.min(w * 0.106, band * [0.22, 0.1, 0.23, 0.14][i]! * (1 - 0.53 * vertical)),
        narrow
          ? Math.min(w * 0.167, scene * 0.113) * mix(0.63, 1, weight)
          : Math.min(w * 0.049, band * 0.076) * mix(0.62, 1, weight),
        p,
      )
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, 2 * PI)
      ctx.clip()
      for (let layer = 1; layer >= 0; layer--) {
        if (layer === 1 && gloss === 1) continue
        if (layer === 0 && gloss === 0) continue
        const img = materials[layer]!
        ctx.globalAlpha = layer ? 1 : gloss
        if (img.naturalWidth) ctx.drawImage(img, cx - radius, cy - radius, 2 * radius, 2 * radius)
        else {
          ctx.fillStyle = layer ? '#ebe7dc' : 'black'
          ctx.fill()
        }
      }
      ctx.restore()
      if (props.progress <= 1.72 || props.progress > 2.56) return
      node.style.transform = `translate3d(${cx}px,${cy}px,0)`
      node.style.fontWeight = String(Math.round(400 + 200 * weight))
      node.style.setProperty('--radius', radius + 'px')
      node.style.setProperty('--gap', (radius + (narrow ? 24 : band * 0.052)) + 'px')
    })
  }
  function animate(now: number) {
    if (last) {
      const dt = Math.min(50, now - last)
      phase += dt * 0.00078
      transition = Math.min(1, transition + dt / 800)
    }
    last = now
    draw()
    raf = requestAnimationFrame(animate)
  }
  function sync() {
    cancelAnimationFrame(raf)
    last = 0
    running.value = visible && !paused.value && !document.hidden && props.progress < 2.65 && props.reading < 1
    if (!running.value) {
      transition = 1
      draw()
    }
    if (running.value) raf = requestAnimationFrame(animate)
  }
  const stop = watch([paused, () => props.progress < 2.65, () => props.reading < 1], sync)
  const redraw = watch(
    () => props.progress,
    () => {
      if (paused.value) draw()
    },
  )
  for (const img of materials)
    img.onload = () => {
      if (paused.value) draw()
    }
  const resize = new ResizeObserver(([entry]) => {
    if (!entry) return
    w = entry.contentRect.width - 2 * bleed
    h = entry.contentRect.height - 2 * bleed
    const scale = Math.min(devicePixelRatio, 1.5)
    const width = Math.round(entry.contentRect.width * scale),
      height = Math.round(entry.contentRect.height * scale)
    if (el.width !== width) el.width = width
    if (el.height !== height) el.height = height
    ctx.setTransform(scale, 0, 0, scale, bleed * scale, bleed * scale)
    draw()
  })
  const layout = new ResizeObserver(() => {
    sceneHeight = steps.offsetHeight
    draw()
  })
  layout.observe(steps)
  resize.observe(el)
  const observer = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    sync()
  })
  observer.observe(el)
  document.addEventListener('visibilitychange', sync)
  cleanup = () => {
    stopSelection()
    stop()
    redraw()
    for (const img of materials) img.onload = null
    cancelAnimationFrame(raf)
    observer.disconnect()
    layout.disconnect()
    resize.disconnect()
    document.removeEventListener('visibilitychange', sync)
  }
})
onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <div
    class="wave"
    :style="{
      opacity: Math.max(0, 1 - Math.max(0, progress - 2) * 1.8),
      transform: reading ? 'translateY(' + (-105 * reading) + '%)' : undefined,
    }"
    :inert="progress > 2.1 || reading >= 0.45"
  >
    <canvas ref="canvas" aria-hidden="true" />
    <div
      class="steps"
      :inert="!interactive"
      :style="{ opacity: Math.min(1, (progress - 1.72) * 4) }"
    >
      <button
        v-for="([name, detail], i) in steps"
        :key="name"
        type="button"
        class="wave-step"
        data-button-hover="off"
        :aria-describedby="tipId + i"
        :inert="compact && i !== current && i !== next"
        :aria-pressed="current === i"
        :class="{ above: !compact && i > 0, current: current === i, upcoming: compact && i === next }"
        @pointerenter="hoverStep($event, i)"
        @pointerleave="hovered = false"
        @focus="focusStep($event, i)"
        @blur="focused = false"
        @click="selectStep(i)"
      >
        <span>{{ name }}</span>
        <span :id="tipId + i" class="sr-only">{{ detail }}</span>
      </button>
    </div>
    <div
      v-if="progress > 1.3 && progress < 2.6"
      class="step-tip"
      :style="{ opacity: Math.min(1, (progress - 1.75) * 5, (2.4 - progress) * 4) }"
      aria-hidden="true"
    >
      <div v-for="([name, detail, visual], i) in steps" :key="name" class="detail" :class="{ current: current === i }">
        <img v-if="typeof visual === 'string'" class="visual" :src="visual" alt="" />
        <div v-else class="visual"><component :is="visual" stroke="1.4" /></div>
        <strong>{{ name }}</strong>
        <p>{{ detail }}</p>
      </div>
    </div>
    <SceneControl v-model="paused" />
  </div>
</template>

<style scoped>
.wave {
  position: absolute;
  inset: 0 0 auto;
  height: var(--crop-h, 100%);
  color: var(--palette-milk);
}
canvas {
  position: absolute;
  inset: -56px;
  width: calc(100% + 112px);
  max-width: none;
  height: calc(100% + 112px);
}
.wave-step {
  position: absolute;
  top: -22px;
  left: -22px;
  width: 44px;
  height: 44px;
  pointer-events: auto;
  font-size: clamp(14px, 1.46cqw, 28px);
  outline: none;
}
.wave-step::before,
.wave-step span:first-child {
  position: absolute;
  top: 50%;
  left: 50%;
  pointer-events: auto;
}
.wave-step::before {
  content: '';
  width: max(44px, calc(2 * var(--radius) + 16px));
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  border: 1px solid #fff6;
  transition: border-color 800ms ease-in-out;
}
.wave-step.current::before,
.wave-step:focus-visible::before {
  border-color: currentColor;
}
.wave-step span:first-child {
  transform: translateX(-50%);
  padding: calc(var(--gap) - 0.6em) 0.45em 0.6em;
  white-space: nowrap;
  line-height: 1.2;
}
.wave-step.above span:first-child {
  transform: translate(-50%, -100%);
  padding-block: 0.6em calc(var(--gap) - 0.6em);
}
.step-tip {
  position: absolute;
  display: grid;
  top: 51%;
  right: 5%;
  width: min(43cqw, 540px);
  padding: 1.2em 1.35em;
  border-radius: 18px;
  background: var(--palette-milk);
  color: var(--palette-ink);
  font-size: clamp(15px, 1.08cqw, 19px);
  line-height: 1.38;
  pointer-events: none;
}
.detail {
  min-width: 0;
  grid-area: 1 / 1;
}
.visual {
  display: grid;
  place-items: center;
  background: #394431;
  width: 100%;
  height: clamp(56px, calc(var(--crop-h) * 0.49 - 225px), 200px);
  object-fit: cover;
  border-radius: 10px;
  margin-bottom: 0.85em;
}
.step-tip strong {
  display: block;
  font-size: 1.3em;
  font-weight: 600;
  letter-spacing: -0.03em;
  margin-bottom: 0.35em;
}
.step-tip strong::first-letter {
  text-transform: uppercase;
}
.visual svg {
  width: 100%;
  height: 65%;
  color: var(--palette-milk);
}
.detail > * {
  opacity: 0;
  transform: translateY(-5px);
  transition: opacity 350ms ease-in, transform 450ms ease-in;
}
.detail.current > * {
  opacity: 1;
  transform: translateY(0);
  transition: opacity 520ms ease-out 300ms, transform 720ms cubic-bezier(0.22, 1, 0.36, 1) 250ms;
}
.detail.current p {
  transition-delay: 370ms, 300ms;
}
.detail .visual,
.detail.current .visual {
  transform: none;
  transition: opacity 800ms ease-in-out;
}
@media (max-width: 767px) {
  .steps {
    height: var(--scene-height);
  }
  .wave-step span:first-child {
    padding-inline: 0.25em;
    font-size: clamp(14px, 4.4cqw, 18px);
  }
  .wave-step span:first-child::after {
    content: ' →';
    position: absolute;
    opacity: 0;
    transition: opacity 600ms;
  }
  .wave-step.upcoming span:first-child::after {
    opacity: 1;
  }
  .step-tip {
    top: calc(var(--scene-height) * 0.47);
    left: 5%;
    width: 90%;
    padding: 14px;
    font-size: clamp(14px, 3.95cqw, 17px);
  }
  .visual {
    height: clamp(48px, calc(var(--scene-height) * 0.53 - 181px), 200px);
    margin-bottom: 8px;
  }
}
</style>
