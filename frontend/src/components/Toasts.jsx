import { Toaster } from 'sonner'
import './Toasts.css'

// Short notes after an action ("Code copied"), shown as a paper slip in the corner.
// Built on Sonner (github.com/emilkowalski/sonner, MIT); the look is ours (Toasts.css).
// Anywhere in the app: import { toast } from 'sonner'; toast('Code copied', { description: 'REF-R01' })
export default function Toasts() {
  return (
    <Toaster
      position="bottom-right"
      duration={2600}
      gap={10}
      toastOptions={{
        unstyled: true,
        classNames: { toast: 'slip', title: 'slip__title', description: 'slip__text' },
      }}
    />
  )
}
