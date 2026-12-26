import en from '~/generated/locales/en.portfolio.json'
import ru from '~/generated/locales/ru.portfolio.json'

// Keep portfolio copy out of the initial home bundle.
export function usePortfolioCopy() {
  const { locale } = useI18n()
  return computed(() => locale.value === 'en' ? en : ru)
}
