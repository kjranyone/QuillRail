import { loggerPlugin } from './logger'
import { contentFilterPlugin } from './content-filter'
import { customRoutePlugin } from './custom-route'
import { wordpressImportPlugin } from './wordpress-import'
import { slugGeneratorPlugin } from './slug-generator'
import { themeCustomizerPlugin } from './theme-customizer'

export const allPlugins = [
  loggerPlugin,
  contentFilterPlugin,
  customRoutePlugin,
  wordpressImportPlugin,
  slugGeneratorPlugin,
  themeCustomizerPlugin,
]
