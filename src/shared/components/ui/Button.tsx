import type { ComponentPropsWithoutRef, ComponentPropsWithRef } from 'react'
import { Link } from 'react-router'
import styled, { css } from 'styled-components'
import { fastTransition, latinCaps } from '@/shared/theme/scriptStyles'

type Variant = 'primary' | 'secondary' | 'tertiary'
type Size = 'md' | 'sm'

type StyleProps = { $variant: Variant; $size: Size }

const enabled = '&:not(:disabled):not([aria-disabled="true"])'
const disabled = '&:disabled, &[aria-disabled="true"]'

/** Filled and outlined buttons share the box, label and disabled treatment (components.md §4). */
const boxedStyles = css<StyleProps>`
  min-height: ${({ theme, $size }) => ($size === 'sm' ? theme.layout.buttonHeightSm : theme.layout.buttonHeight)};
  padding-block: ${({ theme }) => theme.space.xs};
  padding-inline: ${({ theme, $size }) => ($size === 'sm' ? theme.space.md : theme.space.lg)};
  border: ${({ theme }) => theme.borders.hairline} solid;
  font-size: ${({ theme }) => theme.fontSizes.xs};
  ${latinCaps(
    (theme) => theme.letterSpacing.label,
    (theme) => theme.fontSizes.md,
  )}

  ${disabled} {
    background: ${({ theme }) => theme.colors.disabledSurface};
    border-color: ${({ theme }) => theme.colors.disabledSurface};
    color: ${({ theme }) => theme.colors.disabledText};
  }
`

const variantStyles = {
  primary: css<StyleProps>`
    ${boxedStyles}
    background: ${({ theme }) => theme.colors.primary};
    border-color: ${({ theme }) => theme.colors.primary};
    color: ${({ theme }) => theme.colors.onPrimary};

    ${enabled}:hover {
      background: ${({ theme }) => theme.colors.primaryHover};
      border-color: ${({ theme }) => theme.colors.primaryHover};
    }

    ${enabled}:active {
      background: ${({ theme }) => theme.colors.primaryActive};
      border-color: ${({ theme }) => theme.colors.primaryActive};
    }
  `,
  secondary: css<StyleProps>`
    ${boxedStyles}
    background: transparent;
    border-color: ${({ theme }) => theme.colors.borderStrong};
    color: ${({ theme }) => theme.colors.text};

    ${enabled}:hover {
      background: ${({ theme }) => theme.colors.surface};
    }

    ${enabled}:active {
      background: ${({ theme }) => theme.colors.surfaceMuted};
    }
  `,
  /** Underlined text action; never uppercased. */
  tertiary: css<StyleProps>`
    min-height: ${({ theme }) => theme.layout.touchTarget};
    padding-block: ${({ theme }) => theme.space.xs};
    padding-inline: 0;
    border: 0;
    background: none;
    color: ${({ theme }) => theme.colors.text};
    font-size: ${({ theme }) => theme.fontSizes.md};
    text-decoration: underline;
    text-decoration-thickness: ${({ theme }) => theme.textDecoration.thickness};
    text-underline-offset: ${({ theme }) => theme.textDecoration.offsetButton};

    ${enabled}:hover {
      text-decoration-thickness: ${({ theme }) => theme.textDecoration.thicknessHover};
    }

    ${enabled}:active {
      color: ${({ theme }) => theme.colors.primaryHover};
    }

    ${disabled} {
      color: ${({ theme }) => theme.colors.disabledText};
      text-decoration: none;
    }
  `,
} as const

const buttonStyles = css<StyleProps>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.space.xs};
  text-align: center;
  border-radius: ${({ theme }) => theme.radii.none};
  font-family: ${({ theme }) => theme.fonts.body};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  line-height: ${({ theme }) => theme.lineHeights.tight};
  text-decoration: none;
  cursor: pointer;
  ${fastTransition('background-color', 'color', 'border-color', 'text-decoration-color', 'text-decoration-thickness')}

  ${({ $variant }) => variantStyles[$variant]}

  ${disabled} {
    cursor: not-allowed;
  }
`

const StyledButton = styled.button<StyleProps>`
  ${buttonStyles}
`

const StyledButtonLink = styled(Link)<StyleProps>`
  ${buttonStyles}
`

type StyleOptions = {
  variant?: Variant
  /** `sm` is the 44px compact button for admin toolbars and the admin account area. */
  size?: Size
}

type ButtonProps = StyleOptions & ComponentPropsWithRef<'button'>

export function Button({ variant = 'primary', size = 'md', type = 'button', ...rest }: ButtonProps) {
  return <StyledButton $variant={variant} $size={size} type={type} {...rest} />
}

type ButtonLinkProps = StyleOptions & ComponentPropsWithoutRef<typeof Link>

/** A router link styled as a button (navigation, not an action). Never mark it `aria-disabled`. */
export function ButtonLink({ variant = 'primary', size = 'md', ...rest }: ButtonLinkProps) {
  return <StyledButtonLink $variant={variant} $size={size} {...rest} />
}
