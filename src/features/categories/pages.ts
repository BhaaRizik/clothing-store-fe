// Route entry of the categories feature, imported only lazily by the router: keeping the page out of `index.ts`
// (which the always-loaded header and footer use for CategoryNavLinks) lets the page code be split into its own chunk.
export { CategoryListPage } from './pages/CategoryListPage'
