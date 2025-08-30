# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Gainz Trackerz is a MyFitnessPal-Premium-style fitness and nutrition tracking application with ML-powered food recognition, adaptive nutrition targets, and personalized workout programming.

## Tech Stack

- **Frontend**: React Native (Expo) for mobile, Next.js 14 for web
- **Backend**: FastAPI (Python) for API and ML services, Node.js for real-time features
- **Database**: PostgreSQL (primary), Redis (caching/queues)
- **ML**: PyTorch for food recognition, Transformers for NLU
- **Infrastructure**: Docker, Kubernetes, GitHub Actions

## Development Commands

```bash
# Install dependencies (from root)
npm install

# Start supporting services first
docker compose up -d postgres redis minio

# Start application services (from Windows PowerShell/Command Prompt)
docker compose up -d api ml-service food-service workout-service

# Alternative: Use the startup scripts
# Windows: start-services.bat
# Linux/Mac: ./start-services.sh

# Test all services are running
python test-api.py

# View logs
docker compose logs -f

# Stop all services
docker compose down

# Database
npm run db:migrate            # Run Prisma migrations
npm run db:seed              # Seed with sample data
npm run db:studio            # Open Prisma Studio

# Testing
npm run test                  # Run all tests
npm run test:unit            # Unit tests only
npm run test:e2e             # E2E tests
npm run test:ml              # ML model tests

# Linting & Formatting
npm run lint                  # ESLint + Python linting
npm run format               # Prettier + Black
npm run typecheck            # TypeScript checks

# Build
npm run build                # Build all apps
npm run build:docker         # Build Docker images
```

## Architecture

### Monorepo Structure
- `apps/` - Frontend and backend applications
  - `mobile/` - React Native app with offline-first sync
  - `web/` - Next.js app with SSR/ISR
  - `api/` - FastAPI backend with modular routers
- `packages/` - Shared code
  - `shared/` - Types, constants, utilities
  - `ui/` - Reusable React components
  - `database/` - Prisma schemas and client
- `services/` - Microservices
  - `ml-service/` - Food recognition, NLU processing
  - `food-service/` - USDA FDC integration, search
  - `workout-service/` - Training logic, progression algorithms

### Key APIs

#### Food Service
- `GET /api/foods/search?q={query}` - Search with images
- `POST /api/foods/barcode` - Barcode lookup
- `POST /api/foods/recognize` - Photo recognition
- `POST /api/foods/voice` - Voice logging

#### Nutrition
- `POST /api/nutrition/log` - Log food entry
- `GET /api/nutrition/daily/{date}` - Daily summary
- `POST /api/nutrition/calculate-tdee` - TDEE calculation
- `PUT /api/nutrition/targets` - Update macro targets

#### Workouts
- `POST /api/workouts/generate` - Generate program
- `POST /api/workouts/log` - Log workout
- `GET /api/workouts/next` - Get next workout
- `POST /api/workouts/adapt` - Weekly adjustments

### ML Pipeline

Food recognition pipeline:
1. Image preprocessing (resize, normalize)
2. Multi-object detection (YOLOv8)
3. Instance segmentation for portions
4. Volume estimation using plate reference
5. Nutrition lookup with confidence scores

### Database Schema

Core entities:
- `User` - Profile, biometrics, goals
- `Food` - USDA data + custom foods
- `FoodLog` - Daily nutrition entries
- `Recipe` - User-created recipes
- `Workout` - Training sessions
- `Exercise` - Exercise library
- `WorkoutSet` - Individual sets with RPE/RIR
- `MacroTarget` - Daily/weekly targets
- `WeightLog` - Weight tracking

### API Integrations

- **USDA FDC API**: `https://fdc.nal.usda.gov/api-guide`
  - Use for food database population
  - Cache results in PostgreSQL
- **Wearables**: Apple HealthKit, Google Fit, Garmin
- **Auth**: Supabase Auth or Auth0
- **Storage**: S3-compatible for images

### Testing Strategy

1. **Unit Tests**: Core calculations (TDEE, macros, progression)
2. **Integration Tests**: API endpoints, database operations
3. **ML Tests**: Model accuracy, edge cases (mixed dishes, poor lighting)
4. **E2E Tests**: Critical user flows (onboarding, food logging, workout completion)

### Deployment

- **Local**: Docker Compose with hot reload
- **Staging**: Kubernetes on AWS EKS
- **Production**: Multi-region with CDN
- **CI/CD**: GitHub Actions with automated testing

### Environment Variables

```
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
USDA_API_KEY=...
AWS_S3_BUCKET=...
ML_SERVICE_URL=http://ml-service:5000
JWT_SECRET=...
SENTRY_DSN=...
```

### Performance Targets

- Food search: <200ms response
- Photo recognition: <2s end-to-end
- API response: <100ms p95
- Mobile app size: <50MB
- Offline capability: 7 days of data