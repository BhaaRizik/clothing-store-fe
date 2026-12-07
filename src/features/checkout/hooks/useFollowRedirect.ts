import { useNavigate } from 'react-router'
import { redirectTarget } from '../utils/redirectTarget'

/** Follows a backend/provider URL: client navigation in the app, a full page load elsewhere. False if refused. */
export function useFollowRedirect() {
  const navigate = useNavigate()
  return (url: string): boolean => {
    const target = redirectTarget(url)
    if (target.kind === 'invalid') return false
    if (target.kind === 'internal') void navigate(target.path)
    else window.location.assign(target.href)
    return true
  }
}
