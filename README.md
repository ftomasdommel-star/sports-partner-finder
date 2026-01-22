# PlayMate - Sports Partner Finder

A full-stack application to help people find partners to play sports like golf, tennis, paddle tennis, and soccer.

## Features

- **User Authentication**: Create an account, log in, and manage your profile
- **Browse Games**: See all available games with filters for sport, skill level, and region
- **Join Games**: Join existing games that match your interests
- **Create Games**: Host your own games with date, time, and location
- **Profile Management**: Set your skill levels for each sport
- **My Games**: Track games you're hosting or participating in

## Tech Stack

### Frontend
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- React Context for state management

### Backend
- Node.js with Express
- MongoDB with Mongoose
- JWT Authentication
- bcryptjs for password hashing

## Getting Started

### Prerequisites

- Node.js 18+ 
- MongoDB (local or Atlas)
- npm or yarn

### Installation

1. Clone the repository:
```bash
cd sports-partner-finder
```

2. Install backend dependencies:
```bash
cd backend
npm install
```

3. Install frontend dependencies:
```bash
cd ../frontend
npm install
```

### Configuration

1. Backend: Create a `.env` file in the `backend` directory:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/sports-partner-finder
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRE=7d
```

2. Frontend: Create a `.env.local` file in the `frontend` directory:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### Running the Application

1. Start MongoDB (if running locally):
```bash
mongod
```

2. (Optional) Seed the database with sample data:
```bash
cd backend
npm run seed
```

This will create sample users and games for testing. Test accounts will be printed in the console.

3. Start the backend server:
```bash
cd backend
npm start
```

4. Start the frontend development server:
```bash
cd frontend
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)
- `PUT /api/auth/profile` - Update profile (protected)

### Games
- `GET /api/games` - Get all games (with optional filters)
- `GET /api/games/:id` - Get single game
- `POST /api/games` - Create new game (protected)
- `POST /api/games/:id/join` - Join a game (protected)
- `POST /api/games/:id/leave` - Leave a game (protected)
- `PUT /api/games/:id` - Update a game (protected, host only)
- `DELETE /api/games/:id` - Delete a game (protected, host only)
- `GET /api/games/user/my-games` - Get user's games (protected)

## Project Structure

```
sports-partner-finder/
├── backend/
│   ├── config/
│   │   └── db.js           # MongoDB connection
│   ├── middleware/
│   │   └── auth.js         # JWT authentication middleware
│   ├── models/
│   │   ├── User.js         # User model
│   │   └── Game.js         # Game model
│   ├── routes/
│   │   ├── auth.js         # Auth routes
│   │   └── games.js        # Game routes
│   ├── server.js           # Express server
│   ├── package.json
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── app/            # Next.js pages
│   │   ├── components/     # React components
│   │   ├── context/        # Auth context
│   │   ├── lib/            # API utilities
│   │   └── types/          # TypeScript types
│   ├── package.json
│   └── .env.local
└── README.md
```

## Sports Supported

- ⛳ Golf
- 🎾 Tennis
- 🏓 Paddle Tennis
- ⚽ Soccer

## Skill Levels

- Beginner
- Intermediate
- Advanced
- Pro
- All Levels (for games open to everyone)

## License

MIT# sports-partner-finder
