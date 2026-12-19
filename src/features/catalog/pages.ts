// Route entry of the catalog feature, imported only lazily by the router: keeping the pages out of `index.ts`
// (which the always-loaded header uses for ProductSearchBox) lets the page code be split into its own chunk.
export { CategoryProductsPage } from './pages/CategoryProductsPage'
export { ProductSearchPage } from './pages/ProductSearchPage'
