'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, AlertCircle, Loader2, Activity } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'

interface ServiceStatus {
  name: string
  url: string
  status: 'loading' | 'success' | 'error'
  response?: any
}

export function TestAPIButton() {
  const [isOpen, setIsOpen] = useState(false)

  const { data: services, isLoading, refetch } = useQuery({
    queryKey: ['api-status'],
    queryFn: async () => {
      const { apiClient } = await import('../../lib/api')
      return apiClient.checkAllServices()
    },
    enabled: false, // Only run when manually triggered
    retry: false,
  })

  const handleTest = () => {
    setIsOpen(true)
    refetch()
  }

  const allServicesHealthy = services?.every(s => s.status === 'success')
  const hasServices = services && services.length > 0

  return (
    <>
      <motion.button
        onClick={handleTest}
        className="group relative overflow-hidden rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 px-6 py-3 text-white hover:bg-white/20 transition-all duration-300"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <div className="flex items-center space-x-2">
          <Activity className="h-5 w-5" />
          <span className="font-medium">Test API Status</span>
          {hasServices && !isLoading && (
            allServicesHealthy ? (
              <CheckCircle className="h-5 w-5 text-green-400" />
            ) : (
              <AlertCircle className="h-5 w-5 text-yellow-400" />
            )
          )}
          {isLoading && <Loader2 className="h-5 w-5 animate-spin" />}
        </div>
        
        {/* Shimmer effect */}
        <div className="absolute inset-0 -top-[2px] bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
      </motion.button>

      {/* Status Modal */}
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="w-full max-w-md bg-white rounded-xl shadow-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Service Status
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
                  <span className="ml-3 text-gray-600">Testing services...</span>
                </div>
              ) : services ? (
                services.map((service, index) => (
                  <motion.div
                    key={service.name}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <span className="font-medium text-gray-900">
                      {service.name}
                    </span>
                    <div className="flex items-center space-x-2">
                      {service.status === 'success' ? (
                        <>
                          <CheckCircle className="h-5 w-5 text-green-500" />
                          <span className="text-sm text-green-600">Online</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-5 w-5 text-red-500" />
                          <span className="text-sm text-red-600">Offline</span>
                        </>
                      )}
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="text-center py-4 text-gray-500">
                  Click "Test Again" to check service status
                </div>
              )}
            </div>

            {hasServices && (
              <div className="mt-6 text-center">
                <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
                  allServicesHealthy 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {allServicesHealthy ? (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      All systems operational
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-4 w-4 mr-2" />
                      Some services need attention
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="mt-6 flex space-x-3">
              <button
                onClick={() => refetch()}
                className="flex-1 btn-primary py-2"
                disabled={isLoading}
              >
                {isLoading ? 'Testing...' : 'Test Again'}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="flex-1 btn-secondary py-2"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </>
  )
}