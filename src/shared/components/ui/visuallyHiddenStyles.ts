import { css } from 'styled-components'

/** Hides content visually while keeping it available to assistive technology. */
export const visuallyHiddenStyles = css`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`

/** Undoes `visuallyHiddenStyles`, e.g. to show a label only from a breakpoint on. */
export const visuallyShownStyles = css`
  position: static;
  width: auto;
  height: auto;
  margin: 0;
  overflow: visible;
  clip: auto;
  white-space: normal;
`
