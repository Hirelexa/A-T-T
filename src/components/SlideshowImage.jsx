import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function SlideshowImage({ images, alt, style }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isHovered, setIsHovered] = useState(false)

  const validImages = Array.isArray(images) ? images.filter(Boolean) : []

  useEffect(() => {
    if (validImages.length <= 1) return
    
    // Only cycle if hovered, or maybe always cycle? 
    // "change to next photo for every 2 sec and add hover effect and animations"
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % validImages.length)
    }, 5000)
    
    return () => clearInterval(interval)
  }, [validImages.length])

  if (validImages.length === 0) return null

  return (
    <div 
      style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', ...style }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <AnimatePresence mode="popLayout">
        <motion.img
          key={currentIndex}
          src={validImages[currentIndex]}
          alt={alt}
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: isHovered ? 1.08 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: 'easeInOut' }}
          style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', inset: 0 }}
        />
      </AnimatePresence>
    </div>
  )
}
