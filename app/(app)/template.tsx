'use client'

import { motion } from 'framer-motion'

// Re-mounts on every navigation inside the shell, giving each page the
// soft fade/slide entrance from the new UI.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
      className="h-full"
    >
      {children}
    </motion.div>
  )
}
