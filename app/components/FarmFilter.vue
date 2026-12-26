<script setup lang="ts">
import { IconCheck, IconChevronDown } from '@tabler/icons-vue'

const copy = usePortfolioCopy()
const value = defineModel<string>({ required: true })
const props = defineProps<{ categories: string[]; label: (name: string) => string }>()
const emit = defineEmits<{ open: [] }>()
const options = computed(() => ['', ...props.categories])
function optionLabel(name: string) {
  return name ? props.label(name) : copy.value.map.all
}
const id = useId()
const root = useTemplateRef('root')
const list = useTemplateRef('list')
const open = ref(false)
const active = ref(0)
let query = '',
  typedAt = 0

function close() {
  open.value = false
}
function outside(event: Event) {
  if (event.target instanceof Node && !root.value?.contains(event.target)) close()
}
function highlight(index: number) {
  active.value = Math.max(0, Math.min(options.value.length - 1, index))
  nextTick(() => {
    const menu = list.value
    const item = menu?.children[active.value] as HTMLElement | undefined
    if (!item || !menu) return
    if (item.offsetTop < menu.scrollTop) menu.scrollTop = item.offsetTop
    else if (item.offsetTop + item.offsetHeight > menu.scrollTop + menu.clientHeight)
      menu.scrollTop = item.offsetTop + item.offsetHeight - menu.clientHeight
  })
}
function toggle() {
  if (open.value) return close()
  emit('open')
  open.value = true
  highlight(options.value.indexOf(value.value))
}
function choose(name: string) {
  value.value = name
  close()
}
function keydown(event: KeyboardEvent) {
  const key = event.key
  if (key === 'Tab' || key === 'Escape') return close()
  if (key === 'Enter' || key === ' ') {
    event.preventDefault()
    return open.value ? choose(options.value[active.value]!) : toggle()
  }
  if (event.altKey || event.ctrlKey || event.metaKey) return
  if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) {
    event.preventDefault()
    if (!open.value) toggle()
    if (key === 'Home') highlight(0)
    else if (key === 'End') highlight(options.value.length - 1)
    else highlight(active.value + (key === 'ArrowDown' ? 1 : -1))
  } else if (key.length === 1) {
    if (!open.value) toggle()
    query = (Date.now() - typedAt > 700 ? '' : query) + key.toLowerCase()
    typedAt = Date.now()
    const i = options.value.findIndex((name) => optionLabel(name).toLowerCase().startsWith(query))
    if (i >= 0) highlight(i)
  }
}
onMounted(() => document.addEventListener('pointerdown', outside, true))
onBeforeUnmount(() => document.removeEventListener('pointerdown', outside, true))
</script>
<template>
  <div ref="root" class="filter">
    <button
      type="button"
      role="combobox"
      :aria-label="copy.map.category"
      :aria-expanded="open"
      :aria-controls="open ? id : undefined"
      :aria-activedescendant="open ? id + '-' + active : undefined"
      @keydown="keydown"
      @click="toggle"
    >
      <span>{{ optionLabel(value) }}</span
      ><IconChevronDown :size="17" />
    </button>
    <div v-if="open" :id="id" ref="list" role="listbox" :aria-label="copy.map.category" data-lenis-prevent>
      <div
        v-for="(name, i) in options"
        :id="id + '-' + i"
        :key="name"
        role="option"
        :aria-selected="name === value"
        :class="{ active: i === active }"
        @mousedown.prevent
        @pointermove="active = i"
        @click="choose(name)"
      >
        <span>{{ optionLabel(name) }}</span
        ><IconCheck v-if="name === value" :size="16" />
      </div>
    </div>
  </div>
</template>
<style scoped>
.filter {
  position: absolute;
  top: 14px;
  left: 14px;
  width: min(268px, 100% - 86px);
  z-index: 4;
  font-size: 14px;
}
button,
[role='option'] {
  display: flex;
  align-items: center;
  justify-content: space-between;
  text-align: left;
  gap: 8px;
  min-height: 44px;
  width: 100%;
  padding: 8px 12px;
  border-radius: 8px;
}
button,
[role='listbox'] {
  border: 1px solid #455149;
  border-radius: 12px;
  background: #171e19fa;
  box-shadow: 0 8px 25px #0003;
}
button span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
svg {
  flex-shrink: 0;
  transition: transform 0.2s;
}
button[aria-expanded='true'] {
  border-color: #b5e9d9;
}
button[aria-expanded='true'] svg {
  transform: rotate(180deg);
}
[role='listbox'] {
  position: absolute;
  top: calc(100% + 6px);
  width: 100%;
  max-height: min(360px, 100cqh - 80px);
  overflow: auto;
  overscroll-behavior: contain;
  padding: 5px;
  scrollbar-width: thin;
  scrollbar-color: #53655c transparent;
}
.active {
  background: #303b34;
}
[aria-selected='true'] {
  color: #aff2de;
}
</style>
