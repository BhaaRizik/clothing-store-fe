import styled from 'styled-components'
import { visuallyHiddenStyles } from './visuallyHiddenStyles'

/** Content available to assistive technology but not shown visually. */
export const VisuallyHidden = styled.span`
  ${visuallyHiddenStyles}
`
