<script setup lang="ts">
import { IconPointer, IconRoute2, IconStack2, IconListCheck, IconBrandFigma, IconBrandVue } from '@tabler/icons-vue'

const copy = usePortfolioCopy()
const photos = ['1-vertical', '5', '7', '10'].map(id => '/home/cases/keys-store/keys-' + id + '.webp')
const screenIds = ['01-home', '02-topup', '03-company-card']
const screens = computed(() => copy.value.productDesigner.screens.map(
  ({ label, text }, i): [string, string, string] => [screenIds[i]!, label, text],
))
const walletPhotos = computed(() => screens.value.map(([id, alt]) => ({ src: '/product-designer/' + id + '.webp', alt })))
</script>

<template>
  <RolePortfolio
    class="product-designer"
    v-slot="{ selected, active }"
    title="product designer"
    tone="#394431"
    :skill-icons="[IconRoute2, IconPointer, IconStack2]"
    :step-visuals="[IconListCheck, IconRoute2, IconBrandFigma, IconBrandVue]"
    :options="screens"
    demo-href="https://www.figma.com/design/nxSWNwbOK3SEk5jOa4ibse/?node-id=2557-6403"
    showcase-title="Keys Store"
    showcase-href="/projects/keys-store"
    :photo-urls="photos"
  >
    <div class="wallet" :class="selected">
      <div class="phone">
        <LazyPortfolioGallery
          :photos="walletPhotos"
          :index="screenIds.indexOf(selected)"
          :active="active"
          slow
        />
      </div>
    </div>
  </RolePortfolio>
</template>
<style scoped>
.product-designer {
  --role-size: 12cqw;
}
.wallet {
  position: absolute;
  inset: -56px;
  display: grid;
  place-items: center;
  background: var(--palette-stone);
  transition: background 1.3s;
}
.wallet[class~='02-topup'] {
  background: color-mix(in srgb, var(--palette-stone) 75%, var(--palette-milk));
}
.wallet[class~='03-company-card'] {
  background: color-mix(in srgb, var(--palette-stone) 95%, var(--palette-ink));
}
.phone {
  position: absolute;
  height: calc(89% - 100px);
  aspect-ratio: 640 / 1422;
  overflow: hidden;
  border-radius: 5% / 2.25%;
  box-shadow:
    0 0 0 5px #222420,
    0 18px 34px #171a1833;
}
</style>
