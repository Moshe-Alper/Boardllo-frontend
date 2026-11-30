import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const GAP = 4 // px between the anchor and the popover
const MARGIN = 8 // px kept clear of the viewport edges

// A small floating panel positioned next to `anchorEl`, rendered into <body>.
// Closes on Escape or a mousedown outside both the panel and the anchor.
// placement: 'bottom' (below the anchor) or 'top' (over the anchor, aligned to its top edge)
export function Popover({ anchorEl, isOpen, onClose, placement = 'bottom', className = '', children }) {
    const popoverRef = useRef(null)
    const [position, setPosition] = useState(null)

    useLayoutEffect(() => {
        if (!isOpen || !anchorEl) return
        function updatePosition() {
            const rect = anchorEl.getBoundingClientRect()
            const el = popoverRef.current
            const width = el?.offsetWidth || 0
            const height = el?.offsetHeight || 0

            let top = placement === 'top' ? rect.top : rect.bottom + GAP
            let left = rect.left
            // Keep it on screen
            left = Math.min(left, window.innerWidth - width - MARGIN)
            top = Math.min(top, window.innerHeight - height - MARGIN)
            setPosition({ top: Math.max(MARGIN, top), left: Math.max(MARGIN, left) })
        }
        updatePosition()
        window.addEventListener('resize', updatePosition)
        window.addEventListener('scroll', updatePosition, true)
        return () => {
            window.removeEventListener('resize', updatePosition)
            window.removeEventListener('scroll', updatePosition, true)
        }
    }, [isOpen, anchorEl, placement])

    useEffect(() => {
        if (!isOpen) return
        function handleMouseDown(ev) {
            if (popoverRef.current?.contains(ev.target)) return
            if (anchorEl?.contains(ev.target)) return
            onClose()
        }
        function handleKeyDown(ev) {
            if (ev.key === 'Escape') onClose()
        }
        document.addEventListener('mousedown', handleMouseDown)
        document.addEventListener('keydown', handleKeyDown)
        return () => {
            document.removeEventListener('mousedown', handleMouseDown)
            document.removeEventListener('keydown', handleKeyDown)
        }
    }, [isOpen, anchorEl, onClose])

    if (!isOpen || !anchorEl) return null

    return createPortal(
        <div
            ref={popoverRef}
            className={`popover ${className}`}
            role="dialog"
            style={{
                top: position?.top ?? 0,
                left: position?.left ?? 0,
                // Measure first, then show in place (avoids a flash at 0,0)
                visibility: position ? 'visible' : 'hidden',
            }}
            // Clicks inside shouldn't reach the anchor's parents (e.g. a task card
            // that opens on click) - React bubbles portal events up the component tree
            onClick={(ev) => ev.stopPropagation()}
        >
            {children}
        </div>,
        document.body
    )
}
