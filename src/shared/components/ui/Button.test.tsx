import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ThemeProvider } from 'styled-components'
import { describe, expect, it, vi } from 'vitest'
import { theme } from '../../theme/theme'
import { Button, ButtonLink } from './Button'

const inProviders = (element: React.ReactElement) => {
  const router = createMemoryRouter([{ path: '/', element }])
  return render(
    <ThemeProvider theme={theme}>
      <RouterProvider router={router} />
    </ThemeProvider>,
  )
}

describe('Button', () => {
  it.each(['primary', 'secondary', 'tertiary'] as const)('renders the %s variant as a native button that is not a submit by default', async (variant) => {
    const onClick = vi.fn()
    inProviders(
      <Button variant={variant} size="sm" onClick={onClick}>
        Apply filters
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Apply filters' })
    expect(button).toHaveAttribute('type', 'button')
    await userEvent.setup().click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('does not act when disabled', async () => {
    const onClick = vi.fn()
    inProviders(
      <Button variant="tertiary" disabled onClick={onClick}>
        Remove
      </Button>,
    )

    await userEvent.setup().click(screen.getByRole('button', { name: 'Remove' }))
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('ButtonLink', () => {
  it('is a link (navigation, not an action) in every variant', () => {
    inProviders(
      <>
        <ButtonLink to="/categories">Browse categories</ButtonLink>
        <ButtonLink to="/" variant="tertiary">
          Go to home
        </ButtonLink>
      </>,
    )

    expect(screen.getByRole('link', { name: 'Browse categories' })).toHaveAttribute('href', '/categories')
    expect(screen.getByRole('link', { name: 'Go to home' })).toHaveAttribute('href', '/')
  })
})
