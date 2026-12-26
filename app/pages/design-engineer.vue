<script setup lang="ts">
import { IconCircleArrowUpRight, IconComponents, IconPointer } from '@tabler/icons-vue'

const { locale } = useI18n()
const copy = usePortfolioCopy()
const floors = computed(() => Object.entries(copy.value.designEngineer.floors).map(
  ([id, label]): [string, string, string] => [id, label, copy.value.designEngineer.mapText],
))
const mapUrl = computed(() => locale.value === 'en'
  ? 'https://ggflex.com/en/arena-breakout-infinite/farm'
  : 'https://ggflex.com/arena-breakout-infinite/farm')
const photos = ['cover-1920', 'menu-lead-1920', 'menu-category-primary-1920', 'vid-1-poster']
  .map(id => '/home/cases/audience/audience-' + id + '.webp')
</script>

<template>
  <RolePortfolio
    class="design-engineer"
    v-slot="{ selected, active }"
    initial="1f"
    title="design engineer"
    tone="#252825"
    :skill-icons="[IconComponents, IconPointer, IconCircleArrowUpRight]"
    :step-visuals="[
      '/design-engineer/farm-motel-first-floor-v2.webp',
      '/design-engineer/farm-motel-second-floor-v2.webp',
      '/design-engineer/farm-map.webp',
      '/design-engineer/farm-markers-v1.webp',
    ]"
    :options="floors"
    :demo-href="mapUrl"
    showcase-title="Audience"
    showcase-href="/projects/audience"
    :photo-urls="photos"
  >
    <LazyEngineerMap :floor="selected" :active="active" :map-url="mapUrl" />
  </RolePortfolio>
</template>

<style scoped>
.design-engineer {
  --role-size: 13cqw;
}
</style>
