// API Ninjas Workout API Client (Fallback for when local workout service is down)
const API_BASE_URL = 'https://api.api-ninjas.com/v1'
const WORKOUT_SERVICE_URL = process.env.NEXT_PUBLIC_WORKOUT_SERVICE_URL || 'http://localhost:5002'

export interface Exercise {
  name: string
  type: string
  muscle: string
  equipment: string
  difficulty: string
  instructions: string
}

export class WorkoutAPI {
  private getApiNinjasHeaders(): Record<string, string> {
    const apiKey = process.env.NEXT_PUBLIC_API_NINJAS_KEY
    if (!apiKey) {
      throw new Error('API Ninjas key not configured')
    }
    return {
      'X-API-Key': apiKey,
      'Content-Type': 'application/json'
    }
  }

  // Try local workout service first, then fallback to API Ninjas
  private async tryLocalFirst<T>(localFn: () => Promise<T>, apiFn: () => Promise<T>): Promise<T> {
    try {
      return await localFn()
    } catch (error) {
      console.log('Local workout service failed, trying API Ninjas fallback')
      return await apiFn()
    }
  }

  async getExercisesByMuscle(muscle: string): Promise<Exercise[]> {
    return this.tryLocalFirst(
      // Try local workout service
      async () => {
        const response = await fetch(`${WORKOUT_SERVICE_URL}/api/exercises?muscle_group=${encodeURIComponent(muscle)}`)
        if (!response.ok) throw new Error('Local service failed')
        return await response.json()
      },
      // Fallback to API Ninjas
      async () => {
        const response = await fetch(`${API_BASE_URL}/exercises?muscle=${encodeURIComponent(muscle)}`, {
          method: 'GET',
          headers: this.getApiNinjasHeaders()
        })

        if (!response.ok) {
          throw new Error(`API error: ${response.status} ${response.statusText}`)
        }

        const exercises = await response.json()
        return exercises.map((exercise: any) => ({
          name: exercise.name || 'Unknown Exercise',
          type: exercise.type || 'Unknown',
          muscle: exercise.muscle || muscle,
          equipment: exercise.equipment || 'None',
          difficulty: exercise.difficulty || 'beginner',
          instructions: exercise.instructions || 'No instructions available'
        }))
      }
    )
  }

  async getExercisesByType(type: string): Promise<Exercise[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/exercises?type=${encodeURIComponent(type)}`, {
        method: 'GET',
        headers: this.headers
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`)
      }

      const exercises = await response.json()
      return exercises.map((exercise: any) => ({
        name: exercise.name || 'Unknown Exercise',
        type: exercise.type || type,
        muscle: exercise.muscle || 'Unknown',
        equipment: exercise.equipment || 'None',
        difficulty: exercise.difficulty || 'beginner',
        instructions: exercise.instructions || 'No instructions available'
      }))
    } catch (error) {
      console.error('Workout API error:', error)
      throw error
    }
  }

  async searchExercises(query: string): Promise<Exercise[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/exercises?name=${encodeURIComponent(query)}`, {
        method: 'GET',
        headers: this.headers
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`)
      }

      const exercises = await response.json()
      return exercises.map((exercise: any) => ({
        name: exercise.name || 'Unknown Exercise',
        type: exercise.type || 'Unknown',
        muscle: exercise.muscle || 'Unknown',
        equipment: exercise.equipment || 'None',
        difficulty: exercise.difficulty || 'beginner',
        instructions: exercise.instructions || 'No instructions available'
      }))
    } catch (error) {
      console.error('Workout API error:', error)
      throw error
    }
  }

  // Generate a balanced workout routine
  async generateWorkoutRoutine(targetMuscles: string[] = ['chest', 'legs', 'back', 'shoulders'], difficulty: string = 'intermediate'): Promise<Exercise[]> {
    try {
      const routine: Exercise[] = []
      
      for (const muscle of targetMuscles) {
        const exercises = await this.getExercisesByMuscle(muscle)
        const filteredExercises = exercises.filter(ex => ex.difficulty === difficulty || ex.difficulty === 'beginner')
        
        if (filteredExercises.length > 0) {
          // Pick 1-2 random exercises for each muscle group
          const shuffled = filteredExercises.sort(() => 0.5 - Math.random())
          routine.push(...shuffled.slice(0, Math.min(2, shuffled.length)))
        }
      }
      
      return routine
    } catch (error) {
      console.error('Error generating workout routine:', error)
      // Return fallback exercises if API fails
      return this.getFallbackWorkout()
    }
  }

  private getFallbackWorkout(): Exercise[] {
    return [
      {
        name: 'Push-ups',
        type: 'strength',
        muscle: 'chest',
        equipment: 'body_only',
        difficulty: 'beginner',
        instructions: 'Start in plank position, lower body to ground, push back up. Keep core tight and body straight.'
      },
      {
        name: 'Bodyweight Squats',
        type: 'strength',
        muscle: 'quadriceps',
        equipment: 'body_only',
        difficulty: 'beginner',
        instructions: 'Stand with feet shoulder-width apart, lower body as if sitting back into chair, return to standing.'
      },
      {
        name: 'Plank',
        type: 'strength',
        muscle: 'abdominals',
        equipment: 'body_only',
        difficulty: 'beginner',
        instructions: 'Hold body in straight line from head to heels, supporting weight on forearms and toes.'
      }
    ]
  }
}

export const workoutAPI = new WorkoutAPI()