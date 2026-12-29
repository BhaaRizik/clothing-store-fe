import styled, { css, useTheme } from 'styled-components'
import { ICON_PATHS, type IconName } from './iconPaths'

type IconSize = 'md' | 'state'

const Svg = styled.svg<{ $size: IconSize; $mirrorInRtl: boolean }>`
  flex: none;
  inline-size: ${({ theme, $size }) => ($size === 'state' ? theme.sizes.iconState : theme.sizes.icon)};
  block-size: ${({ theme, $size }) => ($size === 'state' ? theme.sizes.iconState : theme.sizes.icon)};

  ${({ $mirrorInRtl }) =>
    $mirrorInRtl &&
    css`
      [dir='rtl'] & {
        transform: scaleX(-1);
      }
    `}
`

export type IconProps = {
  /** `md` (20px, default) for controls; `state` (40px, thinner stroke) for state messages. */
  size?: IconSize
  className?: string
}

type BaseIconProps = IconProps & { name: IconName; mirrorInRtl?: boolean }

/** Decorative line icon: always hidden from assistive technology; the accessible name comes from text. */
function Icon({ name, size = 'md', mirrorInRtl = false, className }: BaseIconProps) {
  const theme = useTheme()
  return (
    <Svg
      $size={size}
      $mirrorInRtl={mirrorInRtl}
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={size === 'state' ? theme.sizes.iconStrokeState : theme.sizes.iconStroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICON_PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </Svg>
  )
}

export const AccountIcon = (props: IconProps) => <Icon name="account" {...props} />
export const BagIcon = (props: IconProps) => <Icon name="bag" {...props} />
/** Points to the inline-end; mirrored in RTL. */
export const SignOutIcon = (props: IconProps) => <Icon name="signOut" mirrorInRtl {...props} />
/** Points to the inline-end; mirrored in RTL. */
export const ChevronIcon = (props: IconProps) => <Icon name="chevron" mirrorInRtl {...props} />
export const AlertIcon = (props: IconProps) => <Icon name="alert" {...props} />
export const CheckIcon = (props: IconProps) => <Icon name="check" {...props} />
export const InfoIcon = (props: IconProps) => <Icon name="info" {...props} />
