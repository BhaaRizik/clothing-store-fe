import { render, screen, within } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { describe, expect, it } from 'vitest'
import { theme } from '../theme/theme'
import { StateMessage, type StateMessageProps } from './StateMessage'

const renderMessage = (props: Partial<StateMessageProps> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <StateMessage title="Order placed" description="We sent you a confirmation." {...props} />
    </ThemeProvider>,
  )

describe('StateMessage', () => {
  it('is a section named by its title, with no icon in the neutral tone', () => {
    renderMessage()

    const region = screen.getByRole('region', { name: 'Order placed' })
    expect(within(region).getByRole('heading', { level: 2 })).toHaveTextContent('Order placed')
    expect(region).toHaveTextContent('We sent you a confirmation.')
    expect(region.querySelector('svg')).toBeNull()
  })

  it('announces a success message as a status, with a decorative icon and the text carrying the meaning', () => {
    renderMessage({ tone: 'success', role: 'status', titleAs: 'h1', actions: <a href="/account/orders">My orders</a> })

    const status = screen.getByRole('status')
    expect(within(status).getByRole('heading', { level: 1, name: 'Order placed' })).toBeInTheDocument()
    expect(status).toHaveTextContent('We sent you a confirmation.')
    expect(within(status).getByRole('link', { name: 'My orders' })).toBeInTheDocument()
    const icon = status.querySelector('svg')
    expect(icon).toHaveAttribute('aria-hidden', 'true')
    expect(icon).toHaveAttribute('focusable', 'false')
  })

  it('shows a decorative icon in the error tone, keeping the caller-controlled role', () => {
    renderMessage({ tone: 'error', role: 'alert', title: 'Payment failed', description: 'Please try again.' })

    const alert = screen.getByRole('alert')
    expect(alert).toHaveAccessibleName('Payment failed')
    expect(alert.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})
