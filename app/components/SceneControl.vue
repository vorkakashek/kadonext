<script setup lang="ts">
import { DESKTOP_PAUSE_ICON_PATH, DESKTOP_PLAY_ICON_PATH } from '~/utils/sceneControl'

const paused = defineModel<boolean>({ required: true })
const { t } = useI18n()
</script>

<template>
  <button
    type="button"
    class="motion-control"
    :aria-pressed="!paused"
    :aria-label="paused ? t('accessibility.enableSceneMotion') : t('accessibility.disableSceneMotion')"
    @click="paused = !paused"
  >
    <svg
      class="motion-control__icon motion-control__icon--desktop"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path :d="paused ? DESKTOP_PLAY_ICON_PATH : DESKTOP_PAUSE_ICON_PATH" />
    </svg>
  </button>
</template>
<style scoped src="../assets/css/scene-control.css"></style>
