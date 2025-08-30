# Gainz Trackerz Web App

Beautiful, responsive web dashboard for fitness and nutrition tracking.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:3000
```

## ✨ Features

- **Beautiful Dashboard**: Modern, responsive UI with smooth animations
- **Macro Tracking**: Visual macro rings showing progress
- **Meal Logging**: Quick add with photo, voice, search, and manual entry
- **Real-time API Testing**: Built-in service status checker
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- **Dark Mode Ready**: Theme system built-in

## 🎨 Design System

- **Colors**: Primary blue theme with success/warning/error states
- **Typography**: Inter font with balanced text rendering
- **Components**: Reusable UI components with Framer Motion animations
- **Icons**: Lucide React icon library
- **Styling**: Tailwind CSS with custom utilities

## 📱 Pages

- **Homepage** (`/`): Landing page with features and live API testing
- **Dashboard** (`/dashboard`): Main tracking interface
- **Auth** (`/auth/*`): Login and registration (coming soon)

## 🔧 Tech Stack

- **Next.js 14**: React framework with App Router
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first styling
- **Framer Motion**: Smooth animations
- **TanStack Query**: Data fetching and caching
- **React Hook Form**: Form management
- **Zod**: Runtime type validation

## 🌐 API Integration

The web app connects to your local services:

- **Main API**: `http://localhost:8000`
- **Food Service**: `http://localhost:5001`
- **ML Service**: `http://localhost:5000`
- **Workout Service**: `http://localhost:5002`

## 🎯 Next Steps

1. **Authentication**: Complete auth flows
2. **Food Search**: Integrate with USDA API
3. **Photo Upload**: Connect to ML service
4. **Voice Logging**: Implement speech-to-text
5. **Progress Charts**: Add data visualization
6. **Mobile App**: React Native companion

## 📸 Screenshots

Visit `http://localhost:3000` to see:
- Stunning landing page with gradient hero
- Interactive API status testing
- Beautiful macro progress rings
- Smooth animations throughout