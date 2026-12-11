// Route entry of the auth feature, imported only lazily by the router (the header uses `index.ts`).
export { createAccountGuardLoader, createGuestOnlyLoader } from './loaders/authLoaders'
export { CustomerSessionGuard } from './components/CustomerSessionGuard'
export { RegisterPage } from './pages/RegisterPage'
export { SignInPage } from './pages/SignInPage'
