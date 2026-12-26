<script setup lang="ts">
import { IconX, IconExternalLink, IconHome, IconPlus, IconMinus } from '@tabler/icons-vue'
import type OpenSeadragon from 'openseadragon'
import englishLabels from '~/data/farmLabels.en.json'

const { locale } = useI18n()
const copy = usePortfolioCopy()
const labels: Record<string, string> = englishLabels
function translate(text: string) {
  return locale.value === 'en' ? labels[text] ?? text : text
}

type Pin = [
  x: number,
  y: number,
  floor: string,
  title: string,
  icon: string,
  category: string,
  meta: { floorKnown: boolean; status: string; source: string },
]
const props = defineProps<{ floor: string; active: boolean; mapUrl: string }>()
const base = '/design-engineer/farm/'
const host = useTemplateRef('host')
const layer = useTemplateRef('layer')
const points = shallowRef<Pin[]>([])
const category = ref('')
const selection = shallowRef<Pin>()
const card = useTemplateRef('card')
const closeButton = useTemplateRef('closeButton')
const floorNames = computed<Record<string, string>>(() => copy.value.map.floors)
let trigger: HTMLElement | undefined
let cardWidth = 0,
  cardHeight = 0
function dismiss() {
  selection.value = undefined
  trigger?.focus({ preventScroll: true })
}
function select(pin: Pin, event: MouseEvent) {
  trigger = event.currentTarget as HTMLElement
  if (selection.value === pin) return dismiss()
  selection.value = pin
  nextTick(() => {
    position()
    if (event.detail === 0) closeButton.value?.focus({ preventScroll: true })
  })
}
watch(card, (el, _, onCleanup) => {
  if (!el) return
  const observer = new ResizeObserver(() => {
    cardWidth = el.offsetWidth
    cardHeight = el.offsetHeight
    position()
  })
  observer.observe(el)
  onCleanup(() => observer.disconnect())
})
watch(
  () => props.active,
  (active) => {
    if (!active) selection.value = undefined
  },
)
function placeCard(x: number, y: number, w: number, h: number) {
  if (!card.value) return
  const gutter = 12
  const clamp = (v: number, max: number) => Math.max(gutter, Math.min(v, max - gutter))
  const right = x + 34
  const left = x - cardWidth - 34
  const beside = w >= 520 && (right + cardWidth <= w - gutter || left >= gutter)
  const cardX = beside
    ? right + cardWidth <= w - gutter
      ? right
      : left
    : clamp(x - cardWidth / 2, w - cardWidth)
  const cardY = beside ? y - 18 - cardHeight / 2 : y - 18 > h / 2 ? y - 48 - cardHeight : y + 14
  const top = clamp(cardY, h - cardHeight)
  card.value.style.transform = 'translate3d(' + cardX + 'px,' + top + 'px,0)'
}
const failed = ref(false)
const level = computed(() => points.value.filter((m) => m[2] === props.floor))
const categories = computed(() => Array.from(new Set(level.value.map((m) => m[5])))
  .sort((a, b) => translate(a).localeCompare(translate(b), locale.value)))
const pins = computed(() => level.value.filter((m) => !category.value || m[5] === category.value))
let viewer: OpenSeadragon.Viewer | undefined
const controller = new AbortController()

function position() {
  if (!viewer?.world.getItemCount() || !layer.value) return
  const viewport = viewer.viewport
  const bounds = viewport.getBounds(true)
  const size = viewport.getContainerSize()
  const scale = size.x / bounds.width
  const children = layer.value.children
  pins.value.forEach(([x, y], i) => {
    const node = children[i] as HTMLElement | undefined
    if (!node) return
    const left = (x - bounds.x) * scale
    const top = ((y * 3203) / 6906 - bounds.y) * scale
    const outside = left < 0 || top < 0 || left > size.x || top > size.y
    if (selection.value && pins.value[i] === selection.value) {
      if (outside) selection.value = undefined
      else placeCard(left, top, size.x, size.y)
    }
    if (node.hidden !== outside) node.hidden = outside
    if (!outside) node.style.transform = 'translate3d(' + (left - 17) + 'px,' + (top - 32) + 'px,0)'
  })
}
function reset() {
  if (!viewer?.world.getItemCount()) return
  const v = viewer.viewport
  v.zoomTo(v.getContainerSize().x > 500 ? 9 : 11, undefined, true)
  v.panTo(viewer.world.getItemAt(0).imageToViewportCoordinates(0.438 * 6906, 0.702 * 3203), true)
  v.applyConstraints(true)
  selection.value = undefined
}
function zoom(factor: number) {
  viewer?.viewport.zoomBy(factor)
  viewer?.viewport.applyConstraints()
}
watch(
  () => props.floor,
  (floor) => {
    if (!categories.value.includes(category.value)) category.value = ''
    viewer?.open({ tileSource: base + floor + '.dzi' })
  },
)
watch(
  pins,
  () => {
    selection.value = undefined
    position()
  },
  { flush: 'post' },
)
onMounted(async () => {
  try {
    const [{ default: OSD }, data] = await Promise.all([
      import('openseadragon'),
      $fetch<Pin[]>(base + 'points.json', { signal: controller.signal }),
    ])
    if (!host.value || controller.signal.aborted) return
    points.value = data
    viewer = OSD({
      element: host.value,
      showNavigationControl: false,
      showNavigator: false,
      cooperativeGestures: true,
      visibilityRatio: 1,
      constrainDuringPan: true,
      animationTime: 0.32,
      blendTime: 0.12,
      maxZoomPixelRatio: 5,
      preserveViewport: true,
      gestureSettingsMouse: { clickToZoom: false, dblClickToZoom: true },
      gestureSettingsTouch: { clickToZoom: false, dblClickToZoom: true, pinchToZoom: true },
    })
    viewer.addOnceHandler('open', reset)
    viewer.addHandler('open', position)
    viewer.addHandler('open-failed', () => {
      failed.value = true
    })
    viewer.addHandler('viewport-change', position)
    viewer.addHandler('resize', position)
    viewer.addHandler('canvas-click', () => {
      selection.value = undefined
    })
    viewer.open({ tileSource: base + props.floor + '.dzi' })
  } catch {
    if (!controller.signal.aborted) failed.value = true
  }
})
onBeforeUnmount(() => {
  controller.abort()
  viewer?.destroy()
  viewer = undefined
})
</script>

<template>
  <div class="farm-map" @keydown.esc="selection && dismiss()">
    <div ref="host" class="host" :aria-label="copy.map.title" />
    <a v-if="failed" :href="mapUrl">{{ copy.map.open }}</a>
    <template v-else>
      <div ref="layer" class="pins">
        <button
          v-for="(pin, i) in pins"
          :key="pin[0] + '-' + pin[1] + '-' + i"
          type="button"
          :title="translate(pin[3])"
          :aria-label="translate(pin[3])"
          aria-haspopup="dialog"
          :aria-expanded="selection === pin"
          data-button-hover="off"
          @click="select(pin, $event)"
        >
          <img :src="base + 'pins/' + pin[4] + '.svg'" width="34" height="34" alt="" draggable="false" />
        </button>
      </div>
      <FarmFilter v-if="active" v-model="category" :categories="categories" :label="translate" @open="selection = undefined" />
      <div class="zoom">
        <button type="button" :aria-label="copy.map.zoomIn" @click="zoom(1.5)"><IconPlus /></button>
        <button type="button" :aria-label="copy.map.zoomOut" @click="zoom(1 / 1.5)"><IconMinus /></button>
        <button type="button" :aria-label="copy.map.reset" @click="reset"><IconHome /></button>
      </div>
      <section
        v-if="selection"
        ref="card"
        role="dialog"
        aria-labelledby="pin-title"
        class="popup"
        data-lenis-prevent
      >
        <button ref="closeButton" type="button" :aria-label="copy.map.close" @click="dismiss">
          <IconX :size="16" />
        </button>
        <div class="kind">
          <img :src="base + 'pins/' + selection[4] + '.svg'" width="36" height="36" alt="" />{{
            translate(selection[5])
          }}
        </div>
        <h3 id="pin-title">{{ translate(selection[3]) }}</h3>
        <div class="meta">
          <span>{{ selection[6].floorKnown ? floorNames[selection[2]] : copy.map.unknown }}</span>
          <span>{{ translate(selection[6].status) }}</span>
        </div>
        <a
          v-if="selection[6].source.startsWith('https://')"
          :href="selection[6].source"
          target="_blank"
          rel="noopener noreferrer"
          >{{ copy.map.source }} <IconExternalLink :size="14"
        /></a>
      </section>
    </template>
  </div>
</template>

<style scoped>
.farm-map,
.host,
.pins {
  position: absolute;
  inset: 0;
}
.farm-map {
  isolation: isolate;
  container-type: size;
  --button-hover-fill: #38493e;
  --button-hover-color: #effaf5;
  color: #e5ede8;
  font-size: 16px;
  overflow: hidden;
  background: #191d19;
}
.pins {
  pointer-events: none;
}
.pins button {
  pointer-events: auto;
  position: absolute;
  left: 0;
  top: 0;
  width: 34px;
  height: 34px;
}
.pins button:hover,
.pins button:focus-visible {
  z-index: 1;
  filter: drop-shadow(0 0 4px white);
}

.pins button[aria-expanded='true'] {
  z-index: 1;
}
.pins button[aria-expanded='true']::before {
  content: '';
  position: absolute;
  inset: -6px;
  border-radius: 50%;
  border: 3px solid #c9f8ed;
  box-shadow: 0 0 16px #b8f6e780;
  background: #bcf4e52b;
  z-index: -1;
}
.zoom,
.farm-map > a,
.popup {
  position: absolute;
  z-index: 2;
}
.zoom button,
.farm-map > a,
.popup {
  background: #171e19fa;
  border: 1px solid #455149;
  border-radius: 12px;
}
.zoom {
  top: 14px;
  right: 14px;
  display: grid;
  gap: 5px;
}
.zoom button,
.popup button {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
}
.zoom svg {
  width: 18px;
  height: 18px;
}
.farm-map > a {
  bottom: 15px;
  left: 14px;
  padding: 12px;
}
.popup {
  z-index: 5;
  left: 0;
  top: 0;
  width: min(320px, 100% - 24px);
  padding: 20px;
  border-radius: 17px;
  max-height: calc(100% - 24px);
  overflow: auto;
  overscroll-behavior: contain;
  box-shadow: 0 12px 36px #0004;
}
.popup button {
  position: absolute;
  right: 3px;
  top: 3px;
  border-radius: 50%;
  color: #afbeb6;
}
.kind,
.popup a,
.meta {
  display: flex;
  align-items: center;
}
.kind {
  gap: 12px;
  color: #afbeb6;
  font-size: 12px;
  letter-spacing: 0.045em;
  padding-right: 22px;
}
.popup h3 {
  font-size: 20px;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.025em;
  margin: 14px 0 18px;
}
.meta {
  flex-wrap: wrap;
  gap: 6px;
  color: #acbbb3;
  font-size: 11px;
}
.meta span {
  padding: 4px 7px;
  border: 1px solid #344139;
  border-radius: 5px;
}
.popup a {
  width: fit-content;
  gap: 6px;
  margin-top: 14px;
  color: #b3c6bd;
  font-size: 13px;
}
.popup a:hover {
  color: #bdffed;
}
@container (width < 520px) {
  .popup {
    padding: 14px 16px;
  }
  .popup h3,
  .popup a {
    margin: 8px 0 0;
  }
  .meta {
    margin-top: 10px;
  }
  .kind img {
    width: 28px;
  }
}
</style>
