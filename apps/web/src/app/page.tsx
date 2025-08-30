'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  Camera, 
  Mic, 
  Barcode, 
  Dumbbell, 
  Target, 
  TrendingUp,
  Smartphone,
  Brain,
  Activity,
  Users,
  ChevronRight,
  Play
} from 'lucide-react'
import Link from 'next/link'
import { MacroRing } from '../components/ui/macro-ring'
import { FeatureCard } from '../components/ui/feature-card'
import { TestAPIButton } from '../components/ui/test-api-button'

export default function HomePage() {
  const [hoveredFeature, setHoveredFeature] = useState<string | null>(null)

  const features = [
    {
      icon: Camera,
      title: 'Photo Food Recognition',
      description: 'Snap a picture of your meal and our AI identifies foods and portions instantly',
      color: 'bg-blue-500',
      demo: 'Try Camera'
    },
    {
      icon: Mic,
      title: 'Voice Logging',
      description: 'Say "2 eggs and toast" and watch it automatically log to your diary',
      color: 'bg-green-500',
      demo: 'Try Voice'
    },
    {
      icon: Barcode,
      title: 'Barcode Scanner',
      description: 'Scan any product barcode for instant nutrition information',
      color: 'bg-purple-500',
      demo: 'Scan Code'
    },
    {
      icon: Dumbbell,
      title: 'Smart Workouts',
      description: 'Personalized workout plans that adapt based on your progress',
      color: 'bg-red-500',
      demo: 'View Plans'
    },
    {
      icon: Target,
      title: 'Adaptive Nutrition',
      description: 'Automatically adjusts calories and macros based on your results',
      color: 'bg-orange-500',
      demo: 'See Goals'
    },
    {
      icon: TrendingUp,
      title: 'Progress Analytics',
      description: 'Detailed insights into your fitness journey with trend analysis',
      color: 'bg-indigo-500',
      demo: 'View Stats'
    }
  ]

  const mockMacros = {
    calories: { current: 1847, target: 2200 },
    protein: { current: 128, target: 165 },
    carbs: { current: 195, target: 275 },
    fat: { current: 67, target: 85 }
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-800">
        <div className="absolute inset-0 bg-black/20" />
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl">
              <span className="block">Gainz</span>
              <span className="block bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
                Trackerz
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-xl text-blue-100 sm:text-2xl">
              The most advanced fitness and nutrition tracker with AI-powered insights.
              Track smarter, not harder.
            </p>
            <div className="mt-10 flex items-center justify-center gap-4">
              <Link 
                href="/dashboard" 
                className="btn-primary px-8 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all"
              >
                Start Tracking
                <ChevronRight className="ml-2 h-5 w-5" />
              </Link>
              <button className="btn-ghost border border-white/20 px-6 py-3 text-white hover:bg-white/10">
                <Play className="mr-2 h-5 w-5" />
                Watch Demo
              </button>
            </div>
          </motion.div>

          {/* API Status Indicator */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="mt-12 flex justify-center"
          >
            <TestAPIButton />
          </motion.div>
        </div>
      </section>

      {/* Demo Dashboard Section */}
      <section className="py-16 bg-gray-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">
              Your Personal Nutrition Dashboard
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              Beautiful, intuitive tracking that makes staying on track effortless
            </p>
          </motion.div>

          {/* Mock Dashboard */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            viewport={{ once: true }}
            className="mx-auto max-w-4xl"
          >
            <div className="card bg-white shadow-2xl">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Macro Rings */}
                <div className="space-y-6">
                  <h3 className="text-xl font-semibold text-gray-900">Today's Macros</h3>
                  <div className="grid grid-cols-2 gap-6">
                    <MacroRing
                      label="Calories"
                      current={mockMacros.calories.current}
                      target={mockMacros.calories.target}
                      color="#3b82f6"
                      size="lg"
                    />
                    <MacroRing
                      label="Protein"
                      current={mockMacros.protein.current}
                      target={mockMacros.protein.target}
                      color="#ef4444"
                      suffix="g"
                    />
                    <MacroRing
                      label="Carbs"
                      current={mockMacros.carbs.current}
                      target={mockMacros.carbs.target}
                      color="#22c55e"
                      suffix="g"
                    />
                    <MacroRing
                      label="Fat"
                      current={mockMacros.fat.current}
                      target={mockMacros.fat.target}
                      color="#f59e0b"
                      suffix="g"
                    />
                  </div>
                </div>

                {/* Recent Meals */}
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold text-gray-900">Recent Meals</h3>
                  <div className="space-y-3">
                    {[
                      { name: 'Grilled Chicken Breast', time: '12:30 PM', cals: 284 },
                      { name: 'Greek Yogurt with Berries', time: '9:15 AM', cals: 156 },
                      { name: 'Avocado Toast', time: '8:00 AM', cals: 267 }
                    ].map((meal, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div>
                          <p className="font-medium text-gray-900">{meal.name}</p>
                          <p className="text-sm text-gray-500">{meal.time}</p>
                        </div>
                        <span className="font-semibold text-primary-600">{meal.cals} cal</span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">
              Powered by Advanced AI
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              Experience the future of fitness tracking with cutting-edge technology
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <FeatureCard
                key={feature.title}
                feature={feature}
                index={index}
                isHovered={hoveredFeature === feature.title}
                onHover={setHoveredFeature}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-gray-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center"
          >
            <h2 className="text-3xl font-bold text-white sm:text-4xl mb-12">
              Trusted by Fitness Enthusiasts
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              {[
                { label: 'Active Users', value: '10K+', icon: Users },
                { label: 'Meals Logged', value: '500K+', icon: Camera },
                { label: 'Workouts Completed', value: '25K+', icon: Activity },
                { label: 'AI Accuracy', value: '94%', icon: Brain }
              ].map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className="text-center"
                >
                  <stat.icon className="mx-auto h-12 w-12 text-primary-400 mb-4" />
                  <div className="text-3xl font-bold text-white">{stat.value}</div>
                  <div className="text-gray-400 mt-1">{stat.label}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-primary-600">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center"
          >
            <h2 className="text-3xl font-bold text-white sm:text-4xl">
              Ready to Transform Your Fitness Journey?
            </h2>
            <p className="mt-4 text-xl text-primary-100">
              Join thousands of users who've already discovered the power of smart tracking.
            </p>
            <div className="mt-8 flex items-center justify-center gap-4">
              <Link 
                href="/auth/register" 
                className="btn bg-white text-primary-600 hover:bg-gray-50 px-8 py-3 text-lg font-semibold shadow-lg"
              >
                Start Free Trial
              </Link>
              <Link 
                href="/dashboard" 
                className="btn border-2 border-white text-white hover:bg-white hover:text-primary-600 px-6 py-3"
              >
                View Demo Dashboard
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}