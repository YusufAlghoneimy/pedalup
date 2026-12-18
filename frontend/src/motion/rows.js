// How list rows move when a filter or search changes: they glide to their new places
// and fade in or out. Plain easing, no bounce. Used with Motion (motion.dev, MIT):
//   <motion.li key={id} {...ROW_MOTION}>
export const ROW_MOTION = {
  layout: 'position',
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, transition: { duration: 0.12 } },
  transition: { duration: 0.22, ease: [0.2, 0.8, 0.2, 1] },
}
