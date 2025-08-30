'use client'

interface MacroRingProps {
  label: string
  current: number
  target: number
  color: string
  suffix?: string
  size?: 'sm' | 'md' | 'lg'
}

export function MacroRing({ 
  label, 
  current, 
  target, 
  color, 
  suffix = '',
  size = 'md' 
}: MacroRingProps) {
  const percentage = Math.min((current / target) * 100, 100)
  const radius = size === 'lg' ? 45 : size === 'md' ? 35 : 25
  const strokeWidth = size === 'lg' ? 8 : size === 'md' ? 6 : 4
  const normalizedRadius = radius - strokeWidth / 2
  const circumference = normalizedRadius * 2 * Math.PI
  const strokeDashoffset = circumference - (percentage / 100) * circumference

  const sizeClasses = {
    sm: 'w-16 h-16',
    md: 'w-20 h-20',
    lg: 'w-28 h-28'
  }

  const textSizes = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  }

  return (
    <div className="flex flex-col items-center space-y-2">
      <div className={`relative ${sizeClasses[size]} flex items-center justify-center`}>
        <svg
          className={`${sizeClasses[size]} transform -rotate-90`}
          viewBox={`0 0 ${radius * 2} ${radius * 2}`}
        >
          {/* Background circle */}
          <circle
            stroke="#e5e7eb"
            fill="transparent"
            strokeWidth={strokeWidth}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          {/* Progress circle */}
          <circle
            stroke={color}
            fill="transparent"
            strokeWidth={strokeWidth}
            strokeDasharray={`${circumference} ${circumference}`}
            style={{ strokeDashoffset }}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
            className="transition-all duration-500 ease-out"
          />
        </svg>
        {/* Center text - positioned absolutely and centered */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <div className={`font-bold text-gray-900 ${textSizes[size]} leading-none`}>
            {current}{suffix}
          </div>
          <div className="text-xs text-gray-500 leading-none mt-0.5">
            {Math.round(percentage)}%
          </div>
        </div>
      </div>
      <div className="text-center">
        <div className="text-sm font-medium text-gray-700">{label}</div>
        <div className="text-xs text-gray-500">
          {current} / {target}{suffix}
        </div>
      </div>
    </div>
  )
}