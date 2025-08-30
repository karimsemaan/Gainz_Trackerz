'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Play, Dumbbell, Timer, RotateCw, CheckCircle, Calendar, ChevronLeft, ChevronRight, Target, RefreshCw, Shuffle } from 'lucide-react'
import { apiClient } from '../../lib/api'
import toast from 'react-hot-toast'

interface Exercise {
  id: string
  name: string
  muscle_group: string
  equipment: string
  difficulty: string
  instructions: string
  sets?: number
  reps?: string
  rest?: string
}

interface DailyWorkout {
  day: string
  exercises: Exercise[]
  completed: boolean
  focus: string
  restDay?: boolean
}

interface WorkoutModalProps {
  isOpen: boolean
  onClose: () => void
  userProfile?: any
}

export function WorkoutModal({ isOpen, onClose, userProfile }: WorkoutModalProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [weeklyWorkouts, setWeeklyWorkouts] = useState<DailyWorkout[] | null>(null)
  const [selectedDay, setSelectedDay] = useState(0) // 0 = Monday, 6 = Sunday
  const [workoutCompletions, setWorkoutCompletions] = useState<Record<string, boolean>>({})

  // Get current day for highlighting
  const today = new Date().getDay()
  const currentDayIndex = today === 0 ? 6 : today - 1 // Convert Sunday=0 to index 6, Monday=1 to 0

  useEffect(() => {
    // Load workout completions from localStorage
    const saved = localStorage.getItem('workoutCompletions')
    if (saved) {
      setWorkoutCompletions(JSON.parse(saved))
    }

    // Load saved weekly workout plan
    const savedWeeklyWorkouts = localStorage.getItem('weeklyWorkoutPlan')
    if (savedWeeklyWorkouts) {
      try {
        const parsed = JSON.parse(savedWeeklyWorkouts)
        // Check if the saved workout is still valid (not too old)
        const savedDate = new Date(parsed.generatedDate)
        const currentDate = new Date()
        const daysDiff = Math.floor((currentDate.getTime() - savedDate.getTime()) / (1000 * 60 * 60 * 24))
        
        // Keep workout plan for up to 7 days, then regenerate
        if (daysDiff < 7) {
          setWeeklyWorkouts(parsed.workouts)
        } else {
          // Remove old workout plan
          localStorage.removeItem('weeklyWorkoutPlan')
        }
      } catch (error) {
        console.error('Error loading saved workout plan:', error)
        localStorage.removeItem('weeklyWorkoutPlan')
      }
    }
  }, [])

  useEffect(() => {
    // Set selected day to today when modal opens
    if (isOpen) {
      setSelectedDay(currentDayIndex)
    }
  }, [isOpen, currentDayIndex])

  const saveWorkoutCompletions = (completions: Record<string, boolean>) => {
    setWorkoutCompletions(completions)
    localStorage.setItem('workoutCompletions', JSON.stringify(completions))
  }

  const saveWeeklyWorkouts = (workouts: DailyWorkout[]) => {
    const workoutPlan = {
      workouts,
      generatedDate: new Date().toISOString()
    }
    localStorage.setItem('weeklyWorkoutPlan', JSON.stringify(workoutPlan))
    setWeeklyWorkouts(workouts)
  }

  const replaceExercise = async (dayIndex: number, exerciseIndex: number) => {
    if (!weeklyWorkouts || !userProfile) return
    
    setIsLoading(true)
    try {
      const currentWorkout = weeklyWorkouts[dayIndex]
      const currentExercise = currentWorkout.exercises[exerciseIndex]
      
      // Determine difficulty
      let difficulty = 'intermediate'
      if (userProfile?.activityLevel === 'sedentary' || userProfile?.activityLevel === 'lightly_active') {
        difficulty = 'beginner'
      } else if (userProfile?.activityLevel === 'very_active' || userProfile?.activityLevel === 'extra_active') {
        difficulty = 'expert'
      }
      
      try {
        // Try to get a new exercise from API for the same muscle group
        // Determine workout days based on activity level
        let workoutDays = 5
        if (userProfile?.activityLevel === 'sedentary') {
          workoutDays = 3
        } else if (userProfile?.activityLevel === 'lightly_active') {
          workoutDays = 4
        } else if (userProfile?.activityLevel === 'very_active' || userProfile?.activityLevel === 'extra_active') {
          workoutDays = 6
        }

        const workoutData = await apiClient.generateWorkout({
          goal: userProfile?.goal || 'maintain_weight',
          level: difficulty,
          days_per_week: workoutDays,
          equipment: ['bodyweight', 'dumbbell', 'barbell'],
          focus_areas: [currentExercise.muscle_group]
        })
        
        const newExercises = workoutData.workout_plan?.exercises || []
        // Find an exercise that's different from the current one
        const replacement = newExercises.find(ex => 
          ex.name.toLowerCase() !== currentExercise.name.toLowerCase()
        ) || newExercises[0]
        
        if (replacement) {
          const updatedWorkouts = [...weeklyWorkouts]
          updatedWorkouts[dayIndex].exercises[exerciseIndex] = replacement
          saveWeeklyWorkouts(updatedWorkouts)
          toast.success(`Replaced ${currentExercise.name} with ${replacement.name}! 🔄`)
        } else {
          toast.error('No alternative exercises found. Try generating a new workout.')
        }
      } catch (error) {
        // Fallback replacement from our comprehensive list
        const muscleGroup = currentExercise.muscle_group
        const fallbackOptions = {
          'chest': ['Incline Push-ups', 'Wide Push-ups', 'Chest Dips', 'Wall Push-ups'],
          'back': ['Superman', 'Reverse Fly', 'Inverted Rows', 'Band Pull Aparts'],
          'shoulders': ['Pike Push-ups', 'Lateral Raises', 'Arm Circles', 'Wall Handstand'],
          'triceps': ['Tricep Dips', 'Diamond Push-ups', 'Overhead Extension', 'Close-Grip Push-ups'],
          'biceps': ['Hammer Curls', 'Bicep Curls', 'Chin-ups', 'Resistance Band Curls'],
          'quadriceps': ['Jump Squats', 'Bulgarian Split Squats', 'Step-ups', 'Wall Sit'],
          'glutes': ['Hip Thrusts', 'Single Leg Glute Bridge', 'Clamshells', 'Donkey Kicks'],
          'calves': ['Single Leg Calf Raise', 'Jump Rope', 'Calf Raise Hold', 'Seated Calf Raise']
        }
        
        const options = fallbackOptions[muscleGroup as keyof typeof fallbackOptions] || ['Jumping Jacks']
        const randomReplacement = options[Math.floor(Math.random() * options.length)]
        
        const newExercise = {
          id: `${currentWorkout.day}_replacement_${Date.now()}`,
          name: randomReplacement,
          muscle_group: muscleGroup,
          equipment: 'bodyweight',
          difficulty: difficulty,
          instructions: `Perform ${randomReplacement} with proper form and control.`,
          sets: currentExercise.sets || 3,
          reps: currentExercise.reps || '8-12',
          rest: currentExercise.rest || '60 seconds'
        }
        
        const updatedWorkouts = [...weeklyWorkouts]
        updatedWorkouts[dayIndex].exercises[exerciseIndex] = newExercise
        saveWeeklyWorkouts(updatedWorkouts)
        toast.success(`Replaced ${currentExercise.name} with ${randomReplacement}! 🔄`)
      }
    } catch (error) {
      console.error('Exercise replacement failed:', error)
      toast.error('Failed to replace exercise. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const generateWeeklyWorkout = async () => {
    setIsLoading(true)
    try {
      // Determine difficulty and workout days based on activity level
      let difficulty = 'intermediate'
      let workoutDays = 5 // Default to 5 days
      
      if (userProfile?.activityLevel === 'sedentary') {
        difficulty = 'beginner'
        workoutDays = 3
      } else if (userProfile?.activityLevel === 'lightly_active') {
        difficulty = 'beginner'
        workoutDays = 4
      } else if (userProfile?.activityLevel === 'moderately_active') {
        difficulty = 'intermediate'
        workoutDays = 5
      } else if (userProfile?.activityLevel === 'very_active') {
        difficulty = 'expert'
        workoutDays = 6
      } else if (userProfile?.activityLevel === 'extra_active') {
        difficulty = 'expert'
        workoutDays = 6
      }

      // Create dynamic workout plan based on activity level
      const createWorkoutPlan = (days: number): DailyWorkout[] => {
        const allDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        const focusAreas = ['Upper Body', 'Lower Body', 'Push', 'Pull', 'Full Body', 'Cardio']
        const workoutPlan: DailyWorkout[] = []

        for (let i = 0; i < 7; i++) {
          let isWorkoutDay = false
          
          if (days === 3) {
            // Mon, Wed, Fri
            isWorkoutDay = i === 0 || i === 2 || i === 4
          } else if (days === 4) {
            // Mon, Tue, Thu, Fri
            isWorkoutDay = i === 0 || i === 1 || i === 3 || i === 4
          } else if (days === 5) {
            // Mon, Tue, Thu, Fri, Sat
            isWorkoutDay = i !== 2 && i !== 6 // Not Wed or Sun
          } else if (days === 6) {
            // All days except Sunday
            isWorkoutDay = i !== 6
          } else {
            // Default to 5 days
            isWorkoutDay = i !== 2 && i !== 6
          }
          
          workoutPlan.push({
            day: allDays[i],
            exercises: [],
            completed: false,
            focus: isWorkoutDay ? focusAreas[i % focusAreas.length] : 'Rest Day',
            restDay: !isWorkoutDay
          })
        }

        return workoutPlan
      }

      const workoutPlan = createWorkoutPlan(workoutDays)

      // Generate exercises for each workout day using structured local templates
      const generateStructuredWorkout = (focus: string, difficulty: string): Exercise[] => {
        const workoutTemplates = {
          'Upper Body': {
            beginner: [
              { name: 'Wall Push-ups', muscle_group: 'chest', instructions: 'Stand arm\'s length from wall, push against wall. Keep body straight.', sets: 2, reps: '8-10' },
              { name: 'Incline Push-ups', muscle_group: 'chest', instructions: 'Push-ups with hands on elevated surface. Progress to floor push-ups.', sets: 2, reps: '6-8' },
              { name: 'Arm Circles', muscle_group: 'shoulders', instructions: 'Extend arms, make small then large circles forward and backward.', sets: 2, reps: '10 each direction' },
              { name: 'Modified Plank', muscle_group: 'core', instructions: 'Hold plank from knees. Keep straight line from knees to head.', sets: 2, reps: '15-20 seconds' },
              { name: 'Seated Tricep Dips', muscle_group: 'triceps', instructions: 'Sit on chair edge, lower body with arms, push back up.', sets: 2, reps: '5-8' },
              { name: 'Standing Side Bends', muscle_group: 'core', instructions: 'Stand straight, bend sideways reaching toward ground.', sets: 2, reps: '8-10 each side' },
              { name: 'Shoulder Shrugs', muscle_group: 'shoulders', instructions: 'Lift shoulders up toward ears, hold, then release.', sets: 2, reps: '10-12' },
              { name: 'Dead Bug', muscle_group: 'core', instructions: 'Lie on back, extend opposite arm and leg slowly.', sets: 2, reps: '6-8 each side' }
            ],
            intermediate: [
              { name: 'Push-ups', muscle_group: 'chest', instructions: 'Standard push-ups with proper form. Lower chest to ground, push back up.', sets: 3, reps: '8-12' },
              { name: 'Pike Push-ups', muscle_group: 'shoulders', instructions: 'In downward dog position, lower head toward ground, push back up.', sets: 3, reps: '8-10' },
              { name: 'Tricep Dips', muscle_group: 'triceps', instructions: 'Using chair or bench, lower body and push back up with arms.', sets: 3, reps: '8-12' },
              { name: 'Plank', muscle_group: 'core', instructions: 'Hold body in straight line from head to heels on forearms.', sets: 3, reps: '30-45 seconds' },
              { name: 'Diamond Push-ups', muscle_group: 'triceps', instructions: 'Push-ups with hands forming diamond shape under chest.', sets: 3, reps: '6-10' },
              { name: 'Side Plank', muscle_group: 'core', instructions: 'Hold side plank position, switch sides.', sets: 2, reps: '20-30 seconds each' },
              { name: 'Chest Dips', muscle_group: 'chest', instructions: 'Lower body between parallel surfaces, push back up.', sets: 3, reps: '8-12' },
              { name: 'Mountain Climbers', muscle_group: 'core', instructions: 'In plank position, alternate bringing knees to chest rapidly.', sets: 3, reps: '20-30 seconds' },
              { name: 'Lateral Raises', muscle_group: 'shoulders', instructions: 'Raise arms out to sides to shoulder height with control.', sets: 3, reps: '10-15' }
            ],
            expert: [
              { name: 'Decline Push-ups', muscle_group: 'chest', instructions: 'Push-ups with feet elevated on surface. Focus on control.', sets: 4, reps: '10-15' },
              { name: 'Handstand Push-ups', muscle_group: 'shoulders', instructions: 'Against wall, lower head to ground and press back up.', sets: 4, reps: '5-10' },
              { name: 'One-Arm Push-ups', muscle_group: 'chest', instructions: 'Single arm push-up progression. Use assistance if needed.', sets: 3, reps: '3-8 each arm' },
              { name: 'L-Sit Hold', muscle_group: 'core', instructions: 'Sit with legs extended, lift body off ground with arms.', sets: 3, reps: '10-20 seconds' },
              { name: 'Archer Push-ups', muscle_group: 'chest', instructions: 'Wide push-up shifting weight to one side, alternate.', sets: 3, reps: '6-10 each side' },
              { name: 'Plank to Push-up', muscle_group: 'core', instructions: 'From plank, push up to high plank, return to forearms.', sets: 3, reps: '8-12' },
              { name: 'Typewriter Pull-ups', muscle_group: 'back', instructions: 'Pull up and shift left/right at top. Alternative rows if no bar.', sets: 3, reps: '4-8 each side' },
              { name: 'Ring/TRX Tricep Extensions', muscle_group: 'triceps', instructions: 'Lean forward, extend arms overhead, return with control.', sets: 4, reps: '8-15' },
              { name: 'Single Arm Plank', muscle_group: 'core', instructions: 'Hold plank with one arm extended forward.', sets: 2, reps: '15-25 seconds each' }
            ]
          },
          'Lower Body': {
            beginner: [
              { name: 'Bodyweight Squats', muscle_group: 'quadriceps', instructions: 'Stand with feet shoulder-width apart, lower as if sitting, return to standing.', sets: 2, reps: '8-12' },
              { name: 'Modified Lunges', muscle_group: 'quadriceps', instructions: 'Step forward into shallow lunge, use wall for balance if needed.', sets: 2, reps: '6-8 each leg' },
              { name: 'Glute Bridges', muscle_group: 'glutes', instructions: 'Lie on back, lift hips up squeezing glutes, lower slowly.', sets: 2, reps: '8-12' },
              { name: 'Wall Sit', muscle_group: 'quadriceps', instructions: 'Sit against wall with thighs parallel to floor.', sets: 2, reps: '15-20 seconds' },
              { name: 'Calf Raises', muscle_group: 'calves', instructions: 'Stand on balls of feet, raise and lower heels with control.', sets: 2, reps: '12-15' },
              { name: 'Side Steps', muscle_group: 'glutes', instructions: 'Step sideways keeping tension, return to center.', sets: 2, reps: '8-10 each direction' },
              { name: 'Leg Swings', muscle_group: 'hip_flexors', instructions: 'Hold wall, swing leg forward and back, then side to side.', sets: 1, reps: '8-10 each leg' },
              { name: 'Seated Leg Extensions', muscle_group: 'quadriceps', instructions: 'Sit in chair, extend one leg straight, hold, lower.', sets: 2, reps: '8-10 each leg' }
            ],
            intermediate: [
              { name: 'Jump Squats', muscle_group: 'quadriceps', instructions: 'Perform squat, then jump explosively, land softly.', sets: 3, reps: '8-12' },
              { name: 'Reverse Lunges', muscle_group: 'quadriceps', instructions: 'Step backward into lunge, return to starting position.', sets: 3, reps: '10-12 each leg' },
              { name: 'Single Leg Glute Bridges', muscle_group: 'glutes', instructions: 'Bridge with one leg extended, squeeze glutes at top.', sets: 3, reps: '8-10 each leg' },
              { name: 'Bulgarian Split Squats', muscle_group: 'quadriceps', instructions: 'Rear foot elevated, lower into lunge position.', sets: 3, reps: '8-12 each leg' },
              { name: 'Single Leg Calf Raises', muscle_group: 'calves', instructions: 'Calf raises on one foot, use wall for balance.', sets: 3, reps: '10-15 each leg' },
              { name: 'Lateral Lunges', muscle_group: 'glutes', instructions: 'Step wide to side, lower into side lunge, return.', sets: 3, reps: '8-10 each side' },
              { name: 'Single Leg Deadlifts', muscle_group: 'glutes', instructions: 'Stand on one leg, hinge at hip reaching toward ground.', sets: 3, reps: '8-10 each leg' },
              { name: 'Step-ups', muscle_group: 'quadriceps', instructions: 'Step up onto sturdy surface, step down with control.', sets: 3, reps: '10-12 each leg' },
              { name: 'Curtsy Lunges', muscle_group: 'glutes', instructions: 'Cross leg behind and lower into curtsy position.', sets: 3, reps: '8-10 each leg' }
            ],
            expert: [
              { name: 'Pistol Squats', muscle_group: 'quadriceps', instructions: 'Single leg squat to full depth. Use assistance if needed.', sets: 4, reps: '3-8 each leg' },
              { name: 'Jump Lunges', muscle_group: 'quadriceps', instructions: 'Explosive switch between lunge positions in mid-air.', sets: 4, reps: '10-16 total' },
              { name: 'Single Leg Hip Thrusts', muscle_group: 'glutes', instructions: 'Hip thrust with one leg, maximum glute contraction.', sets: 4, reps: '8-12 each leg' },
              { name: 'Shrimp Squats', muscle_group: 'quadriceps', instructions: 'Single leg squat holding other leg in front.', sets: 3, reps: '3-6 each leg' },
              { name: 'Broad Jumps', muscle_group: 'quadriceps', instructions: 'Jump forward as far as possible, land softly.', sets: 3, reps: '5-8' },
              { name: 'Single Leg Box Step Downs', muscle_group: 'quadriceps', instructions: 'Step down from box on one leg with control.', sets: 3, reps: '8-12 each leg' },
              { name: 'Dragon Squats', muscle_group: 'quadriceps', instructions: 'Deep single leg squat with other leg extended forward.', sets: 3, reps: '4-8 each leg' },
              { name: 'Plyometric Lateral Lunges', muscle_group: 'glutes', instructions: 'Explosive side to side lunge jumps.', sets: 3, reps: '8-12 each side' },
              { name: 'Single Leg Deadlift to Knee Drive', muscle_group: 'glutes', instructions: 'Single leg deadlift with explosive knee drive at top.', sets: 3, reps: '6-10 each leg' }
            ]
          },
          'Push': {
            beginner: [
              { name: 'Wall Push-ups', muscle_group: 'chest', instructions: 'Stand arm\'s length from wall, push against wall.', sets: 2, reps: '8-12' },
              { name: 'Incline Push-ups', muscle_group: 'chest', instructions: 'Hands on elevated surface, push-up motion.', sets: 2, reps: '6-10' },
              { name: 'Overhead Reach', muscle_group: 'shoulders', instructions: 'Reach arms overhead alternating, focus on extension.', sets: 2, reps: '10-12 each' },
              { name: 'Modified Tricep Dips', muscle_group: 'triceps', instructions: 'Hands on chair, feet on ground, dip motion.', sets: 2, reps: '5-8' },
              { name: 'Push-up Hold', muscle_group: 'chest', instructions: 'Hold top position of push-up for time.', sets: 2, reps: '10-15 seconds' },
              { name: 'Arm Circles', muscle_group: 'shoulders', instructions: 'Small to large circles, forward and backward.', sets: 2, reps: '8-10 each direction' },
              { name: 'Wall Angels', muscle_group: 'shoulders', instructions: 'Back to wall, slide arms up and down like snow angel.', sets: 2, reps: '8-12' },
              { name: 'Modified Plank', muscle_group: 'core', instructions: 'Plank from knees, maintain straight line.', sets: 2, reps: '15-20 seconds' }
            ],
            intermediate: [
              { name: 'Standard Push-ups', muscle_group: 'chest', instructions: 'Full push-ups with proper form and control.', sets: 3, reps: '8-15' },
              { name: 'Pike Push-ups', muscle_group: 'shoulders', instructions: 'Downward dog position, lower head toward hands.', sets: 3, reps: '6-12' },
              { name: 'Tricep Dips', muscle_group: 'triceps', instructions: 'Chair or bench dips, full range of motion.', sets: 3, reps: '8-15' },
              { name: 'Diamond Push-ups', muscle_group: 'triceps', instructions: 'Hands in diamond shape under chest.', sets: 3, reps: '6-12' },
              { name: 'Lateral Raises', muscle_group: 'shoulders', instructions: 'Raise arms to sides, shoulder height.', sets: 3, reps: '10-15' },
              { name: 'Chest Squeeze Push-ups', muscle_group: 'chest', instructions: 'Push-ups with hands closer together.', sets: 3, reps: '8-12' },
              { name: 'Overhead Press', muscle_group: 'shoulders', instructions: 'Press imaginary weight overhead, full extension.', sets: 3, reps: '10-15' },
              { name: 'Tricep Push-ups', muscle_group: 'triceps', instructions: 'Push-ups with elbows close to body.', sets: 3, reps: '6-10' },
              { name: 'Plank Up-Downs', muscle_group: 'core', instructions: 'From plank to push-up position and back.', sets: 3, reps: '8-12' }
            ],
            expert: [
              { name: 'Decline Push-ups', muscle_group: 'chest', instructions: 'Feet elevated, hands on ground push-ups.', sets: 4, reps: '10-20' },
              { name: 'Handstand Push-ups', muscle_group: 'shoulders', instructions: 'Against wall, lower head to ground and press up.', sets: 4, reps: '3-10' },
              { name: 'Ring Tricep Dips', muscle_group: 'triceps', instructions: 'Using rings or suspension trainer for instability.', sets: 4, reps: '8-15' },
              { name: 'One-Arm Push-ups', muscle_group: 'chest', instructions: 'Single arm push-up, progress gradually.', sets: 3, reps: '1-6 each arm' },
              { name: 'Archer Push-ups', muscle_group: 'chest', instructions: 'Wide push-up shifting weight side to side.', sets: 3, reps: '6-12 total' },
              { name: 'Pseudo Planche Push-ups', muscle_group: 'shoulders', instructions: 'Hands by ribs, lean forward, push-up motion.', sets: 3, reps: '5-12' },
              { name: 'Hindu Push-ups', muscle_group: 'shoulders', instructions: 'Dive bomber motion, flow between positions.', sets: 3, reps: '8-15' },
              { name: 'Explosive Push-ups', muscle_group: 'chest', instructions: 'Push up explosively, hands leave ground.', sets: 4, reps: '5-12' },
              { name: 'Typewriter Push-ups', muscle_group: 'chest', instructions: 'Wide push-up, shift left and right at bottom.', sets: 3, reps: '4-8 each side' }
            ]
          },
          'Pull': {
            beginner: [
              { name: 'Wall Pull-ups', muscle_group: 'back', instructions: 'Face wall, pull body toward wall with arms.', sets: 2, reps: '8-10' },
              { name: 'Bent-over Row Motion', muscle_group: 'back', instructions: 'Bend over, pull elbows back squeezing shoulder blades.', sets: 2, reps: '10-12' },
              { name: 'Superman', muscle_group: 'back', instructions: 'Lie face down, lift chest and legs off ground.', sets: 2, reps: '6-10' },
              { name: 'Reverse Fly', muscle_group: 'back', instructions: 'Bend forward, raise arms out to sides.', sets: 2, reps: '8-12' },
              { name: 'Doorway Pull', muscle_group: 'back', instructions: 'Hold doorway, lean back and pull body forward.', sets: 2, reps: '5-8' },
              { name: 'Arm Circles Backward', muscle_group: 'shoulders', instructions: 'Large arm circles moving backward.', sets: 2, reps: '8-10' },
              { name: 'Shoulder Blade Squeezes', muscle_group: 'back', instructions: 'Squeeze shoulder blades together, hold.', sets: 2, reps: '10-12' },
              { name: 'Modified Dead Bug', muscle_group: 'core', instructions: 'Lie on back, slowly extend opposite arm and leg.', sets: 2, reps: '6-8 each side' }
            ],
            intermediate: [
              { name: 'Inverted Rows', muscle_group: 'back', instructions: 'Lie under table, pull chest toward edge.', sets: 3, reps: '8-12' },
              { name: 'Pull-ups/Chin-ups', muscle_group: 'back', instructions: 'Hang from bar, pull body up until chin over bar.', sets: 3, reps: '3-10' },
              { name: 'Superman Pulls', muscle_group: 'back', instructions: 'Superman position with pulling motion.', sets: 3, reps: '10-15' },
              { name: 'Reverse Fly', muscle_group: 'back', instructions: 'Bend forward, raise arms out wide squeezing back.', sets: 3, reps: '12-15' },
              { name: 'Face Pulls', muscle_group: 'back', instructions: 'Pull resistance toward face at shoulder height.', sets: 3, reps: '12-15' },
              { name: 'Bicep Curls', muscle_group: 'biceps', instructions: 'Curl resistance up toward shoulders.', sets: 3, reps: '10-15' },
              { name: 'Hammer Curls', muscle_group: 'biceps', instructions: 'Curl with palms facing each other.', sets: 3, reps: '10-15' },
              { name: 'Towel Door Rows', muscle_group: 'back', instructions: 'Towel around door handle, lean back and row.', sets: 3, reps: '8-12' },
              { name: 'Band Pull Aparts', muscle_group: 'back', instructions: 'Pull resistance band apart at chest height.', sets: 3, reps: '12-15' }
            ],
            expert: [
              { name: 'Weighted Pull-ups', muscle_group: 'back', instructions: 'Pull-ups with added resistance or backpack.', sets: 4, reps: '5-12' },
              { name: 'Muscle-ups', muscle_group: 'back', instructions: 'Pull-up transitioning to dip at top.', sets: 3, reps: '1-5' },
              { name: 'Archer Pull-ups', muscle_group: 'back', instructions: 'Pull-up shifting weight to one side.', sets: 3, reps: '3-8 each side' },
              { name: 'One-Arm Pull-up Progression', muscle_group: 'back', instructions: 'Single arm pull-up with assistance.', sets: 3, reps: '1-3 each arm' },
              { name: 'Typewriter Pull-ups', muscle_group: 'back', instructions: 'Pull up and shift left/right at top.', sets: 3, reps: '4-8 total' },
              { name: 'L-sit Pull-ups', muscle_group: 'back', instructions: 'Pull-ups with legs extended forward.', sets: 3, reps: '3-8' },
              { name: 'Commando Pull-ups', muscle_group: 'back', instructions: 'Pull up to one side of bar, alternate sides.', sets: 3, reps: '4-10 total' },
              { name: 'Wide Grip Pull-ups', muscle_group: 'back', instructions: 'Pull-ups with hands wider than shoulders.', sets: 4, reps: '6-12' },
              { name: 'Clapping Pull-ups', muscle_group: 'back', instructions: 'Explosive pull-up releasing hands at top.', sets: 3, reps: '1-5' }
            ]
          },
          'Full Body': {
            beginner: [
              { name: 'Modified Burpees', muscle_group: 'full body', instructions: 'Step back to plank instead of jumping, step forward.', sets: 2, reps: '5-8' },
              { name: 'Marching in Place', muscle_group: 'cardio', instructions: 'March in place lifting knees moderately high.', sets: 2, reps: '30 seconds' },
              { name: 'Standing Side Reaches', muscle_group: 'core', instructions: 'Reach overhead and to the side, alternate sides.', sets: 2, reps: '8-10 each side' },
              { name: 'Modified Jumping Jacks', muscle_group: 'cardio', instructions: 'Step side to side while raising arms.', sets: 2, reps: '15-20' },
              { name: 'Wall Sit with Arm Raises', muscle_group: 'full body', instructions: 'Wall sit while raising and lowering arms.', sets: 2, reps: '10-15 seconds' },
              { name: 'Standing Hip Circles', muscle_group: 'core', instructions: 'Hands on hips, make circles with hips.', sets: 2, reps: '5-8 each direction' },
              { name: 'Basic Bear Crawl', muscle_group: 'full body', instructions: 'Crawl forward on hands and knees slowly.', sets: 2, reps: '10-15 seconds' },
              { name: 'Dead Bug', muscle_group: 'core', instructions: 'Lie on back, extend opposite arm and leg slowly.', sets: 2, reps: '5-8 each side' }
            ],
            intermediate: [
              { name: 'Standard Burpees', muscle_group: 'full body', instructions: 'Squat down, jump back to plank, jump feet forward, jump up.', sets: 3, reps: '8-15' },
              { name: 'Mountain Climbers', muscle_group: 'core', instructions: 'Plank position, alternate bringing knees to chest rapidly.', sets: 3, reps: '20-30 seconds' },
              { name: 'Jumping Jacks', muscle_group: 'cardio', instructions: 'Jump feet apart while raising arms overhead.', sets: 3, reps: '20-30' },
              { name: 'High Knees', muscle_group: 'cardio', instructions: 'Run in place lifting knees as high as possible.', sets: 3, reps: '20-30 seconds' },
              { name: 'Bear Crawl', muscle_group: 'full body', instructions: 'Crawl forward on hands and feet keeping knees off ground.', sets: 3, reps: '15-30 seconds' },
              { name: 'Plank to Downward Dog', muscle_group: 'full body', instructions: 'From plank, push hips up into downward dog position.', sets: 3, reps: '8-12' },
              { name: 'Turkish Get-up (Modified)', muscle_group: 'full body', instructions: 'From lying, sit up and stand, reverse motion.', sets: 2, reps: '3-5 each side' },
              { name: 'Star Jumps', muscle_group: 'cardio', instructions: 'Jump spreading arms and legs wide, return to center.', sets: 3, reps: '10-15' },
              { name: 'Thrusters (Bodyweight)', muscle_group: 'full body', instructions: 'Squat down, stand and press arms overhead.', sets: 3, reps: '8-12' }
            ],
            expert: [
              { name: 'Burpee with Tuck Jump', muscle_group: 'full body', instructions: 'Standard burpee with tuck jump at the end.', sets: 4, reps: '8-15' },
              { name: 'Single Leg Burpees', muscle_group: 'full body', instructions: 'Perform burpee on one leg, switch legs each rep.', sets: 3, reps: '6-12 total' },
              { name: 'Man Makers', muscle_group: 'full body', instructions: 'Burpee with push-up and mountain climber combination.', sets: 3, reps: '5-10' },
              { name: 'Turkish Get-ups', muscle_group: 'full body', instructions: 'Complete get-up movement from lying to standing.', sets: 3, reps: '3-6 each side' },
              { name: 'Bear Complex', muscle_group: 'full body', instructions: 'Bear crawl forward, backward, and in patterns.', sets: 3, reps: '30-45 seconds' },
              { name: 'Sprawls', muscle_group: 'full body', instructions: 'Explosive burpee-like movement with faster pace.', sets: 4, reps: '10-20' },
              { name: 'Devils Press', muscle_group: 'full body', instructions: 'Burpee into double overhead reach movement.', sets: 3, reps: '6-12' },
              { name: 'Commando Crawl', muscle_group: 'full body', instructions: 'Army crawl forward using only arms and core.', sets: 3, reps: '20-30 seconds' },
              { name: 'Plyometric Star Jumps', muscle_group: 'full body', instructions: 'Explosive star jumps with maximum height.', sets: 3, reps: '8-15' }
            ]
          }
        }

        const difficultyLevel = workoutTemplates[focus as keyof typeof workoutTemplates]?.[difficulty as keyof typeof workoutTemplates['Upper Body']] 
          || workoutTemplates['Full Body'][difficulty as keyof typeof workoutTemplates['Full Body']]
          || workoutTemplates['Full Body']['beginner']
        
        // Shuffle exercises and take 8-10 for variety
        const shuffled = [...difficultyLevel].sort(() => 0.5 - Math.random())
        const selectedExercises = shuffled.slice(0, Math.min(9, shuffled.length))
        
        return selectedExercises.map((exercise, index) => ({
          id: `${focus}_${difficulty}_${index + 1}`,
          name: exercise.name,
          muscle_group: exercise.muscle_group,
          equipment: 'bodyweight',
          difficulty: difficulty,
          instructions: exercise.instructions,
          sets: exercise.sets || 3,
          reps: exercise.reps || '8-12',
          rest: '60-90 seconds'
        }))
      }

      // Generate workouts for each day
      for (const dayWorkout of workoutPlan) {
        if (!dayWorkout.restDay) {
          dayWorkout.exercises = generateStructuredWorkout(dayWorkout.focus, difficulty)
        }
      }

      saveWeeklyWorkouts(workoutPlan)
      toast.success('💪 Weekly workout plan generated and saved!')
    } catch (error) {
      console.error('Workout generation failed:', error)
      toast.error('Failed to generate workout plan. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const markDayComplete = (dayIndex: number) => {
    if (!weeklyWorkouts) return

    const day = weeklyWorkouts[dayIndex]
    const today = new Date().toDateString()
    const completionKey = `${today}_${day.day}`
    
    const newCompletions = { ...workoutCompletions, [completionKey]: true }
    saveWorkoutCompletions(newCompletions)
    
    toast.success(`🎉 ${day.day} workout completed! Great job!`)
  }

  const getDayCompletion = (dayIndex: number) => {
    if (!weeklyWorkouts) return false
    const day = weeklyWorkouts[dayIndex]
    const today = new Date().toDateString()
    const completionKey = `${today}_${day.day}`
    return workoutCompletions[completionKey] || false
  }

  const resetAllCompletions = () => {
    const today = new Date().toDateString()
    const resetCompletions: Record<string, boolean> = {}
    
    // Remove today's completions only
    Object.keys(workoutCompletions).forEach(key => {
      if (!key.startsWith(today)) {
        resetCompletions[key] = workoutCompletions[key]
      }
    })
    
    saveWorkoutCompletions(resetCompletions)
    toast.success('Today\'s workout completions have been reset! 🔄')
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case 'beginner': return 'bg-green-100 text-green-800'
      case 'intermediate': return 'bg-yellow-100 text-yellow-800'
      case 'expert': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getEquipmentEmoji = (equipment: string) => {
    if (equipment.includes('bodyweight') || equipment.includes('body_only')) return '🤸'
    if (equipment.includes('dumbbell')) return '🏋️'
    if (equipment.includes('barbell')) return '💪'
    if (equipment.includes('machine')) return '🔧'
    return '🏃'
  }

  const getDayEmoji = (focus: string, restDay: boolean) => {
    if (restDay) return '😌'
    switch (focus) {
      case 'Upper Body': return '💪'
      case 'Lower Body': return '🦵'
      case 'Push': return '👊'
      case 'Pull': return '🔄'
      case 'Full Body': return '🏃'
      default: return '💪'
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="w-full max-w-5xl bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20 max-h-[95vh] sm:max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200/50">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl">
                  <Calendar className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Weekly Workout Plan
                  </h2>
                  <p className="text-sm text-gray-500">
                    {weeklyWorkouts ? 'Your personalized weekly routine' : 'Generate a weekly workout schedule'}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-xl hover:bg-gray-100/80 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 max-h-[80vh] overflow-y-auto">
              {!weeklyWorkouts ? (
                /* Generate Workout Section */
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">📅</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-4">
                    Ready for a weekly plan?
                  </h3>
                  <p className="text-gray-600 mb-8 max-w-md mx-auto">
                    Generate a complete weekly workout schedule tailored to your fitness level and goals
                  </p>
                  
                  {userProfile && (
                    <div className="bg-gray-50 rounded-xl p-4 mb-6 max-w-md mx-auto">
                      <h4 className="font-medium text-gray-900 mb-2">Your Profile</h4>
                      <div className="text-sm text-gray-600 space-y-1">
                        <p>Goal: <span className="font-medium">{userProfile.goal?.replace('_', ' ')}</span></p>
                        <p>Activity: <span className="font-medium">{userProfile.activityLevel?.replace('_', ' ')}</span></p>
                      </div>
                    </div>
                  )}
                  
                  <button
                    onClick={generateWeeklyWorkout}
                    disabled={isLoading}
                    className="bg-gradient-to-r from-purple-600 to-purple-700 text-white px-8 py-3 rounded-xl hover:from-purple-700 hover:to-purple-800 disabled:opacity-50 transition-all font-medium flex items-center justify-center space-x-2 mx-auto"
                  >
                    {isLoading ? (
                      <>
                        <RotateCw className="h-4 w-4 animate-spin" />
                        <span>Generating...</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        <span>Generate Weekly Plan</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                /* Weekly Workout Display */
                <div className="space-y-6">
                  {/* Week Navigation */}
                  <div className="flex items-center justify-center space-x-2 mb-6">
                    {weeklyWorkouts.map((day, index) => (
                      <button
                        key={day.day}
                        onClick={() => setSelectedDay(index)}
                        className={`flex flex-col items-center p-3 rounded-xl transition-all ${
                          selectedDay === index
                            ? 'bg-purple-600 text-white shadow-md'
                            : index === currentDayIndex
                            ? 'bg-blue-100 text-blue-800 border-2 border-blue-300'
                            : getDayCompletion(index)
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        <div className="text-lg mb-1">{getDayEmoji(day.focus, day.restDay || false)}</div>
                        <div className="text-xs font-medium">{day.day.slice(0, 3)}</div>
                        {getDayCompletion(index) && (
                          <CheckCircle className="h-3 w-3 mt-1 text-green-600" />
                        )}
                        {index === currentDayIndex && !getDayCompletion(index) && (
                          <div className="w-2 h-2 bg-blue-600 rounded-full mt-1"></div>
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Control Buttons */}
                  <div className="flex items-center justify-center space-x-3 mb-4">
                    <button
                      onClick={generateWeeklyWorkout}
                      disabled={isLoading}
                      className="bg-gradient-to-r from-purple-600 to-purple-700 text-white px-4 py-2 rounded-lg hover:from-purple-700 hover:to-purple-800 disabled:opacity-50 transition-all flex items-center space-x-2"
                    >
                      <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                      <span>Regenerate Plan</span>
                    </button>
                    
                    <button
                      onClick={resetAllCompletions}
                      className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors flex items-center space-x-2"
                    >
                      <RotateCw className="h-4 w-4" />
                      <span>Reset Progress</span>
                    </button>
                  </div>

                  {/* Selected Day Workout */}
                  {weeklyWorkouts[selectedDay] && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-2xl font-bold text-gray-900">
                            {weeklyWorkouts[selectedDay].day}
                          </h3>
                          <p className="text-purple-600 font-medium">
                            {weeklyWorkouts[selectedDay].focus}
                            {selectedDay === currentDayIndex && (
                              <span className="ml-2 text-blue-600">• Today</span>
                            )}
                          </p>
                        </div>
                        
                        {!weeklyWorkouts[selectedDay].restDay && !getDayCompletion(selectedDay) && (
                          <button
                            onClick={() => markDayComplete(selectedDay)}
                            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
                          >
                            <CheckCircle className="h-4 w-4" />
                            <span>Mark Complete</span>
                          </button>
                        )}

                        {getDayCompletion(selectedDay) && (
                          <div className="flex items-center space-x-2 text-green-600">
                            <CheckCircle className="h-5 w-5" />
                            <span className="font-medium">Completed!</span>
                          </div>
                        )}
                      </div>

                      {/* Rest Day */}
                      {weeklyWorkouts[selectedDay].restDay ? (
                        <div className="text-center py-12 bg-gradient-to-r from-green-50 to-blue-50 rounded-xl">
                          <div className="text-6xl mb-4">😌</div>
                          <h4 className="text-xl font-semibold text-gray-900 mb-2">Rest Day</h4>
                          <p className="text-gray-600">
                            Take time to recover and let your muscles repair. Light stretching or walking is perfect!
                          </p>
                        </div>
                      ) : (
                        /* Exercise Cards */
                        <div className="space-y-4">
                          {weeklyWorkouts[selectedDay].exercises.map((exercise, index) => (
                            <motion.div
                              key={exercise.id}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.1 }}
                              className={`border-2 rounded-xl p-6 transition-all ${
                                getDayCompletion(selectedDay)
                                  ? 'border-green-300 bg-green-50'
                                  : 'border-gray-200 bg-gray-50 hover:border-purple-200 hover:bg-purple-50'
                              }`}
                            >
                              <div className="flex items-start space-x-4">
                                <span className="text-3xl">{getEquipmentEmoji(exercise.equipment)}</span>
                                <div className="flex-1">
                                  <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center space-x-3">
                                      <h4 className="font-semibold text-gray-900 text-lg">
                                        {exercise.name}
                                      </h4>
                                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(exercise.difficulty)}`}>
                                        {exercise.difficulty}
                                      </span>
                                    </div>
                                    <button
                                      onClick={() => replaceExercise(selectedDay, index)}
                                      disabled={isLoading}
                                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                                      title="Replace this exercise"
                                    >
                                      <Shuffle className="h-4 w-4" />
                                    </button>
                                  </div>
                                  
                                  <div className="flex items-center space-x-4 mb-3 text-sm text-gray-600">
                                    <div className="flex items-center space-x-1">
                                      <Target className="h-4 w-4" />
                                      <span>{exercise.muscle_group}</span>
                                    </div>
                                    {exercise.sets && (
                                      <div className="flex items-center space-x-1">
                                        <Timer className="h-4 w-4" />
                                        <span>{exercise.sets} sets</span>
                                      </div>
                                    )}
                                    {exercise.reps && <span>• {exercise.reps} reps</span>}
                                    {exercise.rest && <span>• Rest: {exercise.rest}</span>}
                                  </div>
                                  
                                  <p className="text-gray-700 text-sm leading-relaxed">
                                    {exercise.instructions}
                                  </p>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="flex items-center justify-between pt-4 border-t">
                    <button
                      onClick={() => {
                        setWeeklyWorkouts(null)
                        localStorage.removeItem('weeklyWorkoutPlan')
                        toast.success('Workout plan cleared!')
                      }}
                      className="px-4 py-2 text-gray-600 hover:text-gray-800 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                    >
                      New Plan
                    </button>
                    
                    <div className="text-center">
                      <p className="text-sm text-gray-500">
                        {Object.keys(workoutCompletions).filter(key => key.includes(new Date().toDateString())).length} / 5 workouts completed this week
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}