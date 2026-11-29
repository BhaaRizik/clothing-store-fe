import 'i18next'
import type { namespaces } from './resources'

type Namespaces = typeof namespaces

declare module 'i18next' {
  // Keys are typed from the English source, so a wrong key or namespace is a type error.
  interface CustomTypeOptions {
    defaultNS: 'common'
    resources: { [Namespace in keyof Namespaces]: Namespaces[Namespace]['en'] }
  }
}
