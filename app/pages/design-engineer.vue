<script setup lang="ts">
import { IconCircleArrowUpRight, IconComponents, IconPointer } from '@tabler/icons-vue'

useSeoMeta({
  title: 'Антон Берсенев — Design Engineer',
  description:
    'Дизайн интерфейсов и фронтенд на Vue и TypeScript. Интерактивные карты GGFLEX и сайт Audience.',
  ogTitle: 'Антон Берсенев — Design Engineer',
})

const photos = [
  ['cover-1920', 'Меню Audience на телефоне'],
  ['menu-lead-1920', 'Главная Audience на планшете'],
  ['menu-category-primary-1920', 'Категории меню на смартфонах'],
  ['vid-1-poster', 'Сайт Audience на ноутбуке'],
].map(([id, alt]) => ({ src: '/home/cases/audience/audience-' + id + '.webp', alt: alt! }))
const mapText =
  'Если показать все этажи мотеля сразу, метки перекроют друг друга. При смене этажа я меняю план здания и набор точек, сохраняя масштаб и положение карты.'
</script>
<template>
  <RolePortfolio
    class="design-engineer"
    v-slot="{ selected, active }"
    initial="1f"
    title="design engineer"
    position="дизайн-инженером"
    tone="#252825"
    intro="Совмещаю продуктовый дизайн и фронтенд. Проектирую в Figma, проверяю сложные взаимодействия в коде и выпускаю интерфейсы на Vue и TypeScript."
    :skills-title="'Дизайн\nи разработка'"
    :skills="[
      [
        IconComponents,
        'Состояния компонентов',
        'В Figma проектирую состояния загрузки и ошибки. Реализую их в Vue, входные параметры и события описываю в TypeScript.',
      ],
      [
        IconPointer,
        'Прототипы в браузере',
        'Жесты проверяю в коде. Например, при увеличении карты точка между пальцами должна оставаться на месте.',
      ],
      [
        IconCircleArrowUpRight,
        'Релиз',
        'Работаю с Git и Codex. Для KADO и GGFLEX настроил сборку в Nuxt и сам выпускаю обновления.',
      ],
    ]"
    :steps="[
      [
        'черновик',
        'Ставлю точку на плане, выбираю этаж и тип метки. Черновик хранится в локальной базе SQLite. Игроки его пока не видят.',
        '/design-engineer/farm-motel-first-floor-v2.webp',
      ],
      [
        'проверка',
        'Захожу в игру и сверяю метку с местом на карте. В мотеле особенно легко перепутать этажи.',
        '/design-engineer/farm-motel-second-floor-v2.webp',
      ],
      [
        'сборка',
        'Проверенные метки включаю в следующую сборку ggflex.com. Редактор и база остаются у меня на компьютере.',
        '/design-engineer/farm-map.webp',
      ],
      [
        'карта игрока',
        'Игрок выбирает этаж и видит только его метки. Можно оставить, например, одни сейфы и открыть описание каждого.',
        '/design-engineer/farm-markers-v1.webp',
      ],
    ]"
    :feature-title="'Мастерская\nGGFLEX'"
    :feature="[
      'Я делаю GGFLEX — сервис с картами для игроков в Arena Breakout: Infinite. На карте «Ферма» уже больше 400 меток.',
      'Для работы с метками я написал редактор. В нём выбираю место и этаж. Черновики храню в SQLite, а на карту добавляю только те точки, которые проверил в игре.',
    ]"
    demo-title="Карта «Ферма»"
    :options="[
      ['b1', 'Подвал', mapText],
      ['1f', 'Первый этаж', mapText],
      ['2f', 'Второй этаж', mapText],
    ]"
    demo-href="https://ggflex.com/arena-breakout-infinite/farm"
    demo-link="Открыть карту на ggflex.com"
    showcase-title="Audience"
    showcase="Для HookahPlace Audience я спроектировал сайт с меню и бронированием. Чтобы сотрудники могли обновлять меню сами, сделал для них панель управления. Фронтенд и бэкенд написал с помощью ИИ."
    showcase-href="/ru/projects/audience"
    :photos="photos"
  >
    <LazyEngineerMap :floor="selected" :active="active" />
  </RolePortfolio>
</template>

<style scoped>
.design-engineer {
  --role-size: 13cqw;
}
</style>
