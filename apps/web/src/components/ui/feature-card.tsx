'use client'

import { motion } from 'framer-motion'
import { LucideIcon } from 'lucide-react'

interface FeatureCardProps {
  feature: {
    icon: LucideIcon
    title: string
    description: string
    color: string
    demo: string
  }
  index: number
  isHovered: boolean
  onHover: (title: string | null) => void
}

export function FeatureCard({ feature, index, isHovered, onHover }: FeatureCardProps) {
  const Icon = feature.icon

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      viewport={{ once: true }}
      onHoverStart={() => onHover(feature.title)}
      onHoverEnd={() => onHover(null)}
      className="relative overflow-hidden"
    >
      <div className={`card group cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${
        isHovered ? 'shadow-lg -translate-y-1' : ''
      }`}>
        <div className="flex items-start space-x-4">
          <div className={`flex-shrink-0 p-3 rounded-lg ${feature.color} text-white group-hover:scale-110 transition-transform duration-300`}>
            <Icon className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {feature.title}
            </h3>
            <p className="text-gray-600 text-sm leading-relaxed mb-4">
              {feature.description}
            </p>
            <button className="text-primary-600 text-sm font-medium hover:text-primary-700 transition-colors">
              {feature.demo} →
            </button>
          </div>
        </div>

        {/* Hover effect gradient */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-0 group-hover:opacity-20 transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-all duration-700" />
      </div>
    </motion.div>
  )
}