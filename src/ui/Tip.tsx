import { cloneElement, useId, type ReactElement } from 'react'

/**
 * A tooltip in the app's own style, shown when its control is hovered or focused. It hangs off the
 * nearest `.actions` row, so it can't run off the side of a narrow screen.
 */
export function Tip({
  text,
  children,
}: {
  text: string
  children: ReactElement<{ 'aria-describedby'?: string }>
}) {
  const id = useId()
  return (
    // The wrapper is what notices the hover: a disabled button may not.
    <span className="tip-wrap">
      {cloneElement(children, { 'aria-describedby': id })}
      <span role="tooltip" id={id} className="tip">
        {text}
      </span>
    </span>
  )
}
