<script setup lang="ts">
import type { Component } from 'vue'
import { IconBrandTelegram, IconMail, IconMapPin, IconTruckDelivery, IconLayoutDashboard } from '@tabler/icons-vue'
import { onNavWaveEnter, onNavWaveLeave } from '~/utils/navWaveHover'

const waveLink = {
  class: 'wave-link',
  onMouseenter: onNavWaveEnter,
  onMouseleave: onNavWaveLeave,
  onFocus: onNavWaveEnter,
  onBlur: onNavWaveLeave,
}

const props = defineProps<{
  initial?: string
  title: 'design engineer' | 'product designer'
  tone: string
  skillIcons: Component[]
  stepVisuals: (string | Component)[]
  options: [string, string, string][]
  demoHref: string
  showcaseTitle: string
  showcaseHref: string
  photoUrls: string[]
}>()
const { locale } = useI18n()
const copy = usePortfolioCopy()
const page = computed(() => props.title === 'design engineer' ? copy.value.designEngineer : copy.value.productDesigner)
const steps = computed(() => page.value.steps.map(
  ({ label, text }, i): [string, string, string | Component] => [label, text, props.stepVisuals[i]!],
))
const photos = computed(() => props.photoUrls.map((src, i) => ({ src, alt: page.value.photos[i]! })))
const cv = computed(() => locale.value === 'en'
  ? '/design-engineer/Anton_Bersenev_CV_EN.pdf'
  : '/design-engineer/Anton_Bersenev_CV.pdf')
const assetUrl = useCdnAsset()
const localePath = useLocalePath()
const { navigateToSection } = useHomeSectionNavigation()
const otherRole = computed(() =>
  props.title === 'design engineer'
    ? { path: '/product-designer', label: 'Product Designer' }
    : { path: '/design-engineer', label: 'Design Engineer' },
)

function openContacts(event: MouseEvent) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  void navigateToSection('contact')
}

const selected = ref(props.initial ?? props.options[0]![0])
const description = computed(() => props.options.find(([id]) => id === selected.value)?.[2])
const reel = useTemplateRef('reel')
const { progress, reading, demoReady, galleryReady } = usePortfolioSurface(reel)
const { pageIrisLive, surfaceOn } = usePageCanvas()
const covered = computed(() => pageIrisLive.value || surfaceOn.value)
const waiting = ref(covered.value)
if (waiting.value) {
  watch(covered, () => { waiting.value = false }, { once: true, flush: 'post' })
}
</script>

<template>
  <main class="portfolio" :class="{ waiting }">
    <header class="intro">
      <h1 lang="en" :aria-label="title">
        <template v-for="(word, index) in title.split(' ')" :key="word">
          {{ index ? ' ' : '' }}<span aria-hidden="true">{{ word }}</span>
        </template>
      </h1>
      <div class="profile">
        <div class="identity">
          <img :src="assetUrl('/home/anton-avatar.webp')" width="72" height="72" alt="" />
          <div>
            <strong>{{ copy.name }}</strong>
            <div class="location">
              <IconMapPin size="1.1em" stroke="1.6" aria-hidden="true" />
              {{ copy.location }}
            </div>
          </div>
        </div>
        <div class="actions">
          <a :href="cv" download data-button-hover>{{ copy.download }}</a>
          <a href="https://t.me/kadonext" :aria-label="copy.telegram" data-button-hover>
            <IconBrandTelegram size="1.1em" stroke="1.7" aria-hidden="true" />
            Telegram
          </a>
        </div>
      </div>
      <div class="intro-copy">
        <h2>{{ copy.since }}</h2>
        <p>{{ page.intro }}</p>
      </div>
    </header>

    <div ref="reel" class="reel">
      <div class="screen">
        <svg width="0" height="0" class="absolute" aria-hidden="true">
          <defs>
            <clipPath id="flow-surface-clip" clipPathUnits="userSpaceOnUse"><path /></clipPath>
          </defs>
        </svg>
        <div class="frame">
          <FlowSurface mode="window" :tone-color="tone">
            <PortfolioWave
              :steps="steps"
              :progress="progress"
              :reading="reading"
              :class="{ ribbon: progress < 0.5 }"
            />
            <div class="media interactive" inert>
              <slot v-if="demoReady" :selected="selected" :active="progress >= 2.6 && progress <= 3.24" />
            </div>
            <div class="media gallery" inert>
              <LazyPortfolioGallery
                :photos="photos"
                :slow="title === 'design engineer'"
                v-if="galleryReady"
                :active="progress >= 3.75 && progress < 4.12"
              />
            </div>
            <footer class="media contact" inert>
              <picture>
                <img
                  :src="assetUrl('/home/me-1024.webp')"
                  :alt="copy.name"
                  width="1024"
                  height="1164"
                  loading="lazy"
                />
              </picture>
              <div>
                <h2>{{ copy.name.replace(' ', '\n') }}</h2>
                <p>{{ page.contact }}</p>
                <div class="actions">
                  <a href="https://t.me/kadonext" data-button-hover>{{ copy.telegram }}</a>
                  <a :href="cv" download data-button-hover>
                    <svg width="1.2em" height="1.2em" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 10V2h9l5 5v3m-5-8v5h5M5 20v2h14v-2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
                      <text x="12" y="18" text-anchor="middle" fill="currentColor" font-family="Arial, sans-serif" font-size="9" font-weight="700">PDF</text>
                    </svg>
                    {{ copy.download }}
                  </a>
                </div>
                <a v-bind="waveLink" href="mailto:hello@kadonext.com">
                  <IconMail size="1.15em" stroke="1.5" aria-hidden="true" />
                  hello@kadonext.com<TextLinkWave />
                </a>
              </div>
            </footer>
          </FlowSurface>
        </div>
        <section class="caption skills" inert>
          <h2>{{ page.skillsTitle }}</h2>
          <template v-for="({ label, text }, i) in page.skills" :key="label">
            <h3>
              <component :is="skillIcons[i]" class="skill-icon" size="1em" stroke="1.5" aria-hidden="true" />
              {{ label }}
            </h3>
            <p>{{ text }}</p>
          </template>
        </section>
        <section class="caption feature" inert>
          <h2>{{ page.featureTitle }}</h2>
          <div class="feature-body" :class="{ ggflex: title === 'design engineer' }">
            <p v-for="(text, i) in page.feature" :key="text">
              <template v-if="title === 'design engineer'">
                <img v-if="!i" class="feature-mark" src="/design-engineer/ggflex.svg" alt="" />
                <IconMapPin v-else class="feature-mark" aria-hidden="true" />
              </template>
              <component v-else :is="i ? IconLayoutDashboard : IconTruckDelivery" class="feature-mark" aria-hidden="true" />
              {{ text }}
            </p>
          </div>
        </section>
        <section class="caption demo" :class="{ 'map-demo': title === 'design engineer' }" inert>
          <h2>{{ page.demoTitle }}</h2>
          <p>{{ description }}</p>
          <div class="options">
            <button
              v-for="[id, label] in options"
              :key="id"
              type="button"
              :aria-pressed="selected === id"
              @click="selected = id"
            >
              <span>{{ label }}</span>
            </button>
          </div>
          <a v-bind="waveLink" :href="demoHref">{{ page.demoLink }}<TextLinkWave /></a>
        </section>
        <section class="caption showcase" inert>
          <h2>{{ showcaseTitle }}</h2>
          <p>{{ page.showcase }}</p>
          <NuxtLink v-bind="waveLink" :to="localePath(showcaseHref)">
            {{ copy.viewCase.replace('{project}', showcaseTitle) }}<TextLinkWave />
          </NuxtLink>
        </section>
      </div>

      <div class="runway" aria-hidden="true" />
    </div>
    <nav class="portfolio-nav" :aria-label="copy.navigation">
      <NuxtLink v-bind="waveLink" :to="localePath('/')">{{ copy.home }}<TextLinkWave /></NuxtLink>
      <NuxtLink v-bind="waveLink" :to="localePath('/projects')">{{ copy.projects }}<TextLinkWave /></NuxtLink>
      <NuxtLink v-bind="waveLink" :to="localePath(otherRole.path)" lang="en">
        {{ otherRole.label }}<TextLinkWave />
      </NuxtLink>
      <a v-bind="waveLink" :href="localePath('/#contact')" @click="openContacts">{{ copy.contact }}<TextLinkWave /></a>
    </nav>
  </main>
</template>

<style scoped>
.portfolio {
  width: var(--layout-content);
  margin: auto;
  container-type: inline-size;
  --bottom: var(--layout-margin);
  padding-block: calc(var(--layout-surface-top) + var(--space-block)) var(--bottom);
  text-wrap: pretty;
}
h1,
h2,
h3 {
  font-weight: 600;
  letter-spacing: -0.045em;
  line-height: 0.98;
}
h1 {
  grid-column: 1/-1;
  text-align: center;
  font-size: var(--role-size);
  font-stretch: 100%;
  white-space: nowrap;
}
h1 span {
  display: inline-block;
  animation: title-enter 1.1s cubic-bezier(.16, 1, .3, 1) backwards;
  animation-play-state: var(--entry-state, running);
}
h1 span + span {
  animation-delay: 120ms;
}
.waiting {
  --entry-state: paused;
}
.profile,
.identity,
.intro .actions a,
.intro-copy > *,
.frame {
  animation: portfolio-enter 820ms cubic-bezier(.22, 1, .36, 1) 240ms backwards;
  animation-play-state: var(--entry-state, running);
}
.identity,
.intro-copy p {
  animation-delay: 320ms;
}
.intro .actions a {
  animation-delay: 400ms;
}
.intro .actions a + a,
.frame {
  animation-delay: 460ms;
}
@keyframes title-enter {
  from {
    translate: 0 115%;
    clip-path: inset(-20% -10% 100%);
  }
  to {
    translate: 0 0;
    clip-path: inset(-20% -10% -15%);
  }
}
@keyframes portfolio-enter {
  from {
    opacity: 0;
    translate: 0 24px;
  }
}
h2 {
  white-space: pre-line;
  font-size: 5.2cqw;
}
h3 {
  font-size: var(--type-lead);
  letter-spacing: -0.02em;
}
p {
  max-width: 34em;
}
h2 + p,
h3 + p {
  margin-top: 1em;
}
p + h3 {
  margin-top: 2em;
}
.wave-link {
  position: relative;
  display: inline-block;
  text-decoration: none;
}
.wave-link :deep(.text-link-wave) {
  bottom: -0.22em;
}
.wave-link:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 4px;
}
.portfolio-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-block: var(--space-block);
  font-size: var(--type-lead);
  letter-spacing: -0.025em;
}
.portfolio-nav a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
}
.portfolio-nav :deep(.text-link-wave) {
  bottom: calc(50% - 0.9em);
}
.intro {
  display: grid;
  grid-template-columns: 42.5% 1fr;
  /* Match the visible gap between the two words in the title. */
  column-gap: calc(var(--role-size) * 0.29);
  align-items: start;
  row-gap: max(24px, 1.5cqw);
  font-size: var(--type-lead);
  padding-bottom: max(var(--space-block), 7.5cqw);
}
.profile {
  justify-self: end;
  width: min(100%, 23em);
  padding: clamp(16px, 2cqw, 32px);
  background: var(--palette-milk);
  border: 1px solid var(--palette-stone);
  border-radius: 24px;
}
.identity,
.actions,
.options {
  display: flex;
  align-items: center;
  gap: 0.8em;
  flex-wrap: wrap;
}
.identity {
  flex-wrap: nowrap;
  line-height: 1.25;
}
.identity img {
  width: clamp(52px, 6cqw, 84px);
  aspect-ratio: 1;
  height: auto;
  border-radius: 50%;
  object-fit: cover;
}
.intro-copy h2 {
  font-size: 1.25em;
  letter-spacing: -0.03em;
  line-height: 1.15;
}
.intro-copy p {
  margin-top: 0.6em;
}
.location,
.actions {
  font-size: var(--type-body);
}
.location {
  display: flex;
  align-items: center;
  gap: 0.4em;
  margin-top: 0.35em;
  color: var(--palette-ash);
}
.location svg {
  flex-shrink: 0;
}
.profile .actions {
  margin-top: 1.25em;
  gap: 0.55em;
}
.profile .actions a {
  flex: 1 0 auto;
  align-items: center;
  justify-content: center;
  gap: 0.35em;
  min-height: 44px;
  padding-inline: 0.75em;
}
.profile .actions a:last-child {
  background: transparent;
  color: var(--palette-ink);
  border: 1px solid var(--palette-ash);
}
[data-button-hover],
button {
  display: inline-flex;
  padding: 0.65em 1.15em;
  border-radius: 3em;
  text-decoration: none;
  background: var(--palette-ink);
  color: var(--palette-milk);
  --button-hover-fill: var(--palette-moss);
}
.reel {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  --top: var(--layout-surface-top);
  --height: calc(var(--app-screen, 100svh) - var(--top) - var(--bottom));
  overflow: clip;
  overflow-clip-margin: 56px;
  --wave: min(36svh, 32cqw);
  position: relative;
}
.screen {
  position: sticky;
  top: var(--top);
  height: var(--height);
  grid-area: 1 / 1;
  align-self: start;
  pointer-events: none;
  z-index: 1;
}
.frame {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: var(--wave);
}
.media,
.caption {
  position: absolute;
  visibility: hidden;
  opacity: 0;
}
.media {
  inset: 0 auto auto 0;
  isolation: isolate;
}
.media:not([inert]),
.caption:not([inert]) {
  pointer-events: auto;
}
.caption {
  width: 41%;
  left: 3%;
  top: 0;
}
.feature-mark {
  display: none;
}
.feature {
  left: 5%;
  color: var(--palette-milk);
}
.showcase {
  left: 56%;
}
.options {
  gap: 0.4em;
  margin: 1.25em 0;
  font-size: clamp(15px, 1.3cqw, 20px);
}
.options button span {
  position: relative;
  top: 0.12em;
}
.options button[aria-pressed='false'] {
  background: transparent;
  box-shadow: inset 0 0 0 1px currentColor;
  color: inherit;
}
.caption > a {
  display: inline-block;
  margin-top: 1em;
}
.skills {
  left: 54%;
  width: 45%;
}
.skills h2 {
  font-size: 4.7cqw;
}
.skills h3 {
  position: relative;
  margin-top: 1.3em;
}
.skill-icon {
  position: absolute;
  top: 0;
  right: calc(100% + 0.55em);
}
.skills p,
.feature p {
  margin-top: 0.55em;
}
.runway {
  grid-area: 1/1;
  height: 420svh;
  pointer-events: none;
}
.contact {
  display: grid;
  align-items: center;
  min-height: var(--height);
  padding: clamp(32px, 4svh, 72px) 5cqw;
  background: var(--palette-stone);
  color: var(--palette-ink);
}
.contact picture {
  position: absolute;
  right: 0;
  top: 0;
  width: 46%;
  height: 100%;
}
.contact img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 28%;
}
.contact > div {
  position: relative;
  width: 46cqw;
}
.contact h2 {
  font-size: min(9cqw, 17svh);
  line-height: 0.9;
}
.contact p {
  font-size: var(--type-lead);
  max-width: 28em;
}
.contact .actions {
  margin: 1.6em 0;
}
.contact [download] {
  align-items: center;
  gap: 0.45em;
  background: color-mix(in srgb, var(--palette-ink) 8%, transparent);
  color: var(--palette-ink);
}
.contact > div > a {
  display: inline-flex;
  align-items: center;
  gap: 0.4em;
  font-size: var(--type-lead);
}
.gallery[inert] :deep(.motion-control) {
  visibility: hidden;
}
@media (max-width: 767px) {
  .portfolio-nav {
    display: grid;
    grid-template-columns: auto auto;
    justify-items: start;
    padding: 24px 5%;
    font-size: clamp(15px, 5cqw, 21px);
  }
  .portfolio {
    --bottom: max(84px, var(--safe-bottom, 0px));
    --intro-top: calc(var(--layout-surface-top) + 32px);
    padding-top: var(--intro-top);
  }
  .intro {
    display: flex;
    flex-direction: column;
    min-height: calc(72svh - var(--intro-top));
    gap: 24px;
    padding: 0 5%;
  }
  .profile {
    order: 1;
    width: 100%;
    margin-top: auto;
    margin-bottom: -76px;
    z-index: 2;
  }
  .ribbon :deep(.motion-control) {
    top: auto;
    bottom: 12px;
  }
  h1 {
    font-size: 20cqw;
    white-space: normal;
    text-align: left;
    line-height: 0.88;
  }
  h2 {
    font-size: 10cqw;
  }
  .intro-copy {
    font-size: 18px;
  }
  .actions {
    font-size: 16px;
  }
  .reel {
    --wave: min(56svh, 130cqw);
  }
  .feature h2 {
    transform-origin: left top;
  }
  .feature .feature-body {
    padding-top: 4cqw;
  }
  .feature p {
    margin-top: 1.45em;
    font-size: clamp(16px, 4.6cqw, 19px);
    line-height: 1.4;
  }
  .feature-mark {
    display: block;
    width: auto;
    height: 1.55em;
    color: #86ead4;
    margin-bottom: 0.55em;
  }
  .feature .ggflex {
    padding-top: 10cqw;
  }
  .ggflex p {
    display: grid;
    grid-template-columns: 2.45em 1fr;
    column-gap: 0.85em;
    align-items: start;
  }
  .ggflex p + p {
    margin-top: 1.45em;
  }
  .ggflex .feature-mark {
    justify-self: center;
    margin-bottom: 0;
  }
  .skills h2 {
    font-size: 9cqw;
  }
  .skills h3 {
    margin-top: 1em;
    padding-left: 1.4em;
  }
  .skill-icon {
    right: auto;
    left: 0;
  }
  .caption {
    width: 90%;
    left: 5%;
    font-size: 16px;
  }
  .caption p,
  .caption > a {
    margin-top: 0.65em;
  }
  .options {
    margin: 0.8em 0 0;
  }
  .showcase,
  .map-demo {
    display: grid;
    justify-items: start;
  }
  .showcase p {
    order: 1;
    margin-top: 1.5em;
  }
  .map-demo .options {
    order: -1;
    margin: 0 0 0.8em;
  }
  .map-demo p {
    order: 1;
  }
  .options button {
    padding: 0.62em 0.75em;
  }
  .contact {
    --portrait: clamp(160px, 27svh, 58cqw);
    padding: calc(var(--portrait) + 24px) 6cqw 20px;
    align-items: stretch;
    font-size: 16px;
  }
  .contact picture {
    width: 100%;
    height: clamp(var(--portrait), 55svh, 105cqw);
    clip-path: inset(0 0 var(--crop, 0px));
  }
  .contact img {
    object-position: 50% 18%;
    transform-origin: 50% 28%;
    transform: scale(var(--zoom, 1));
  }
  .contact > div {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }
  .contact > div > a {
    margin-top: auto;
  }
  .contact h2 {
    font-size: min(15cqw, 10svh);
  }
  .contact p {
    font-size: 17px;
  }
  .contact .actions {
    margin: 1.3em 0;
    gap: 1em;
  }
}
</style>
