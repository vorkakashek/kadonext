<script setup lang="ts">
import gsap from 'gsap'
const copy = usePortfolioCopy()
const props = defineProps<{
  active: boolean
  photos: { src: string; alt: string }[]
  index?: number
  slow?: boolean
}>()
const current = ref(props.index ?? 0)
const paused = ref(false)
const canvas = useTemplateRef('canvas')
const container = useTemplateRef('container')
let cleanup: (() => void) | undefined
let step: (direction: 1 | -1) => void
let drag: { id: number; x: number; y: number } | undefined

function startDrag(event: PointerEvent) {
  if (props.index !== undefined || !event.isPrimary || event.button !== 0) return
  const target = event.currentTarget as HTMLElement
  target.setPointerCapture(event.pointerId)
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
}

function endDrag(event: PointerEvent) {
  if (event.pointerId !== drag?.id) return
  const dx = event.clientX - drag.x
  const dy = event.clientY - drag.y
  drag = undefined
  if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1)
}

function setup(surface: HTMLCanvasElement) {
  const gl = surface.getContext('webgl', { alpha: false, antialias: false })
  if (!gl) return null
  const program = gl.createProgram()!
  const shader = (type: number, code: string) => {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, code)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh) ?? 'shader')
    gl.attachShader(program, sh)
    gl.deleteShader(sh)
  }
  shader(
    gl.VERTEX_SHADER,
    `attribute vec2 xy;
    varying vec2 uv;
    void main(){gl_Position=vec4(xy,0.,1.);uv=vec2(.5+.5*xy.x,.5-.5*xy.y);}`,
  )
  shader(
    gl.FRAGMENT_SHADER,
    `precision mediump float;
    varying vec2 uv;
    uniform sampler2D beforeShot,afterShot;
    uniform vec2 fitA,fitB;
    uniform float progress;
    void main(){
      vec2 q=uv-.5;
      float ridge=uv.x+.24*q.y+.11*sin(q.y*4.+progress*3.)-mix(-.54,1.54,progress);
      float glass=exp(-44.*ridge*ridge);
      vec2 normal=vec2(1.,.24+.44*cos(q.y*4.+progress*3.));
      vec2 bend=normal*(.067*glass);
      vec3 a=texture2D(beforeShot,.5+(q+bend)*fitA).rgb;
      vec3 b=texture2D(afterShot,.5+(q-bend)*fitB).rgb;
      vec3 col=mix(b,a,smoothstep(-.065,.065,ridge));
      col+=vec3(.085,.077,.06)*exp(-750.*ridge*ridge);
      gl_FragColor=vec4(col,1.);
    }`,
  )
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) ?? 'program')
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const xy = gl.getAttribLocation(program, 'xy')
  gl.enableVertexAttribArray(xy)
  gl.vertexAttribPointer(xy, 2, gl.FLOAT, false, 0, 0)
  const loc = (name: string) => gl.getUniformLocation(program, name)
  const t = loc('progress')
  const textures = [0, 1].map((i) => {
    gl.activeTexture(gl.TEXTURE0 + i)
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    for (const dir of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, dir, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.uniform1i(loc(i ? 'afterShot' : 'beforeShot'), i)
    return tex
  })
  return (from: HTMLImageElement, to: HTMLImageElement) => {
    const ratio = container.value!.clientWidth / container.value!.clientHeight
    surface.height = Math.min(1280, Math.round(container.value!.clientHeight * devicePixelRatio))
    surface.width = Math.round(surface.height * ratio)
    gl.viewport(0, 0, surface.width, surface.height)
    ;[from, to].forEach((img, i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, textures[i]!)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      const f = (ratio * img.naturalHeight) / img.naturalWidth
      gl.uniform2f(loc(i ? 'fitB' : 'fitA'), Math.min(1, f), Math.min(1, 1 / f))
    })
    return (progress: number) => {
      gl.uniform1f(t, progress)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
}

onMounted(() => {
  const surface = canvas.value!
  let render: ReturnType<typeof setup> | undefined
  let visible = false
  let frames: HTMLImageElement[] = []
  let timer = 0
  let tween: gsap.core.Tween | undefined
  let disposed = false
  let manual = false
  function finish() {
    surface.hidden = true
    tween = undefined
    sync()
  }
  function advance(direction: 1 | -1 = 1, byHand = false, target?: number) {
    manual = byHand
    const next = target ?? (current.value + direction + props.photos.length) % props.photos.length
    if (!frames.length) {
      current.value = next
      return
    }
    let draw: ((p: number) => void) | undefined
    try {
      if (render === undefined) render = setup(surface)
      const from = frames[current.value]!
      const to = frames[next]!
      draw = direction === 1 ? render?.(to, from) : render?.(from, to)
    } catch {
      render = null
    }
    if (!draw) {
      current.value = next
      sync()
      return
    }
    const phase = { p: direction === 1 ? 1 : 0 }
    draw(phase.p)
    surface.hidden = false
    tween = gsap.to(phase, {
      p: 1 - phase.p,
      duration: (manual ? 0.65 : 1.2) * (props.slow ? 2 : 1),
      ease: 'power2.inOut',
      onUpdate() {
        draw?.(phase.p)
      },
      onComplete() {
        current.value = next
        finish()
      },
      onReverseComplete: finish,
    })
  }
  watch(() => props.index, (index) => {
    if (index === undefined) return
    tween?.progress(1)
    if (index !== current.value) advance(index > current.value ? 1 : -1, true, index)
    sync()
  })
  step = (direction) => {
    // Take over an automatic transition without jumping to its end first.
    if (tween && !manual && tween.progress() > 0) {
      manual = true
      tween.timeScale(2)
      if (direction === 1) tween.play()
      else tween.reverse()
      return
    }
    if (tween && !manual) {
      tween.kill()
      finish()
    } else if (tween) tween.progress(tween.reversed() ? 0 : 1)
    window.clearTimeout(timer)
    advance(direction, true)
  }
  function sync() {
    window.clearTimeout(timer)
    const run = props.active && visible && !document.hidden
    if (tween) tween.paused(!run || (paused.value && !manual))
    else if (props.index === undefined && run && !paused.value && frames.length)
      timer = window.setTimeout(advance, 4200)
  }
  const stop = watch([paused, () => props.active], sync)
  const observer = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    sync()
  })
  observer.observe(container.value!)
  document.addEventListener('visibilitychange', sync)
  Promise.all(
    props.photos.map(async ({ src }) => {
      const image = new Image()
      image.src = src
      await image.decode()
      return image
    }),
  )
    .then((images) => {
      if (disposed) return
      frames = images
      sync()
    })
    .catch(() => {
      paused.value = true
    })
  cleanup = () => {
    disposed = true
    observer.disconnect()
    document.removeEventListener('visibilitychange', sync)
    stop()
    tween?.kill()
    window.clearTimeout(timer)
    if (render) surface.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext()
  }
})
onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <div
    ref="container"
    class="shots"
    role="group"
    :aria-label="copy.gallery"
    @keydown.left.prevent="index === undefined && step(-1)"
    @keydown.right.prevent="index === undefined && step(1)"
  >
    <div
      class="slides"
      @pointerdown="startDrag"
      @pointerup="endDrag"
      @lostpointercapture="drag = undefined"
    >
      <img v-bind="photos[current]" draggable="false" />
      <canvas ref="canvas" hidden aria-hidden="true" />
    </div>
    <SceneControl v-if="index === undefined" v-model="paused" />
    <div v-if="index === undefined" class="arrows">
      <button class="motion-control" type="button" :aria-label="copy.previous" @click="step(-1)">
        <SiteIcon name="arrow-left" :size="22" />
      </button>
      <button class="motion-control" type="button" :aria-label="copy.next" @click="step(1)">
        <SiteIcon name="arrow-right" :size="22" />
      </button>
    </div>
  </div>
</template>

<style scoped src="../assets/css/scene-control.css"></style>
<style scoped>
.shots,
.slides,
img,
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.slides {
  touch-action: pan-y pinch-zoom;
  user-select: none;
}
.arrows {
  position: absolute;
  right: 1.25rem;
  bottom: 1.25rem;
  display: flex;
  gap: 0.5rem;
}
.arrows .motion-control {
  position: relative;
  inset: auto;
}
</style>
