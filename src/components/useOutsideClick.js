import { useEffect } from 'react'

// Close a popover/menu when the user clicks outside it or presses Escape.
export function useOutsideClick(ref, onClose, active = true) {
  useEffect(() => {
    if (!active) return
    function handle(e) {
      if (ref.current && !ref.current.contains(e.target)) onClose()
    }
    function key(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', handle)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', handle)
      document.removeEventListener('keydown', key)
    }
  }, [ref, onClose, active])
}
