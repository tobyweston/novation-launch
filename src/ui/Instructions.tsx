import { createElement, type ReactNode } from 'react'
import Markdown from 'react-markdown'
import { findMentions, type Mentions } from '../lessons/mentions.ts'
import { circuitTracksPanel } from '../panel/circuitTracks.ts'

type Node = { position?: { start: { offset?: number }; end: { offset?: number } } }

/**
 * A Step's instructions. A line or list item that names pads or buttons shows them on the photo
 * when hovered, focused or tapped.
 */
export function Instructions({
  text,
  onPoint,
}: {
  text: string
  onPoint?: (mentions: Mentions | undefined) => void
}) {
  const block = (tag: 'li' | 'p') =>
    function Block({ node, children }: { node?: Node; children?: ReactNode }) {
      const source = text.slice(node?.position?.start.offset, node?.position?.end.offset)
      const mentions = findMentions(source, circuitTracksPanel)
      if (!onPoint || mentions.controls.length === 0) return createElement(tag, null, children)
      return createElement(
        tag,
        {
          className: 'points',
          tabIndex: 0,
          onMouseEnter: () => onPoint(mentions),
          onMouseLeave: () => onPoint(undefined),
          onFocus: () => onPoint(mentions),
          onBlur: () => onPoint(undefined),
          onClick: () => onPoint(mentions),
        },
        children,
      )
    }
  return (
    <div className="instructions">
      <Markdown components={{ li: block('li'), p: block('p') }}>{text}</Markdown>
    </div>
  )
}
