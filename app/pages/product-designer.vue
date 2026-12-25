<script setup lang="ts">
import { IconPointer, IconRoute2, IconStack2, IconListCheck, IconBrandFigma, IconBrandVue } from '@tabler/icons-vue'

useSeoMeta({
  title: 'Антон Берсенев — Product Designer',
  ogTitle: 'Антон Берсенев — Product Designer',
  description:
    'Продуктовый дизайнер в Москве. Внутренняя система BAT, топливные кошельки «Трассы» и магазин цифровых товаров Keys Store.',
})
const photos = [
  ['1-vertical', 'Витрина Keys Store'],
  ['5', 'Мобильный интерфейс магазина'],
  ['7', 'Выбор подписки'],
  ['10', 'Оформление заказа на планшете'],
].map(([id, alt]) => ({ src: '/home/cases/keys-store/keys-' + id + '.webp', alt: alt! }))
const screens = [
  [
    '01-home',
    'Кошельки',
    'В «Трассе» можно хранить деньги и топливо. Я сделал разные обложки для кошельков, чтобы ещё до оплаты было видно, где остаток в рублях, а где в литрах.',
  ],
  [
    '02-topup',
    'Пополнение',
    'Для пополнения я оставил пользователя на экране кошелька. Сумму можно ввести в панели, которая открывается поверх него.',
  ],
  [
    '03-company-card',
    'Карта',
    'У корпоративной карты свои ограничения. На одном экране я показал, кому выдана карта и какие виды топлива по ней доступны.',
  ],
] satisfies [string, string, string][]
const walletPhotos = screens.map(([id, alt]) => ({ src: '/product-designer/' + id + '.webp', alt }))
</script>
<template>
  <RolePortfolio
    class="product-designer"
    v-slot="{ selected, active }"
    title="product designer"
    position="продуктовым дизайнером"
    tone="#394431"
    intro="Проектирую рабочие инструменты и мобильные приложения. Разбираюсь, как устроена работа людей по обе стороны экрана. Собираю прототипы в Figma и на Vue, чтобы проверить сценарий до разработки."
    skills-title="Как я работаю"
    :skills="[
      [
        IconRoute2,
        'Роли и сценарии',
        'В «Трассе» одну заправку видят по-разному. Водитель выбирает кошелёк, оператор принимает оплату, а компания задаёт условия для карты. Проектирую интерфейс для каждой роли.',
      ],
      [
        IconPointer,
        'Рабочие прототипы',
        'Если поведение экрана зависит от данных, собираю прототип на Vue с помощью Codex. Так можно проверить, что произойдёт при смене условий или ошибке.',
      ],
      [
        IconStack2,
        'Передача в разработку',
        'В Figma собираю UI-кит, описываю состояния компонентов. Сам пишу фронтенд и могу вместе с разработчиком разобрать поведение интерфейса прямо в коде.',
      ],
    ]"
    :steps="[
      [
        'требования',
        'По требованиям менеджера разбираю, какие данные о доставке нужны каждому отделу и где задачи пересекаются.',
        IconListCheck,
      ],
      [
        'прототип',
        'Разделяю работу с доставками на модули. В прототипе показываю, как каждый отдел будет работать с общими данными.',
        IconRoute2,
      ],
      [
        'макеты',
        'В Figma прорабатываю экраны для каждого отдела. Общие элементы интерфейса сохраняю одинаковыми во всех модулях.',
        IconBrandFigma,
      ],
      [
        'сборка на Vue',
        'Сам пишу фронтенд на Vue. У каждого отдела свой интерфейс, а сведения о доставке общие.',
        IconBrandVue,
      ],
    ]"
    :feature-title="'Система для BAT'"
    :feature="[
      'В BAT сотрудники отслеживали доставку рекламных материалов в торговые точки по всей стране. У отделов были разные требования к тому, как показывать одни и те же данные.',
      'Я разделил интерфейс на модули для отделов. По требованиям менеджера собрал прототип, подготовил макеты в Figma и написал фронтенд на Vue. Системой пользовались каждый день.',
    ]"
    demo-title="АЗС «Трасса»"
    :options="screens"
    demo-href="https://www.figma.com/design/nxSWNwbOK3SEk5jOa4ibse/?node-id=2557-6403"
    demo-link="Открыть макеты в Figma"
    showcase-title="Keys Store"
    showcase="При покупке игры нужно сверить платформу и регион активации. Для подписки важны её состав и срок. Я спроектировал карточки обоих типов товаров и оформление заказа, а общие компоненты собрал в UI-кит."
    showcase-href="/ru/projects/keys-store"
    :photos="photos"
  >
    <div class="wallet" :class="selected">
      <div class="phone">
        <LazyPortfolioGallery
          :photos="walletPhotos"
          :index="screens.findIndex(([id]) => id === selected)"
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
