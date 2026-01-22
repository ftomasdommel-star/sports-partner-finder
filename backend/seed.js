const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Game = require('./models/Game');

dotenv.config();

const sampleUsers = [
  {
    name: 'John Smith',
    email: 'john@example.com',
    password: 'password123',
    region: 'New York',
    skillLevels: {
      golf: 'intermediate',
      tennis: 'advanced',
      paddleTennis: 'beginner',
      soccer: 'intermediate'
    },
    bio: 'Love playing sports on weekends!'
  },
  {
    name: 'Sarah Johnson',
    email: 'sarah@example.com',
    password: 'password123',
    region: 'Los Angeles',
    skillLevels: {
      golf: 'advanced',
      tennis: 'pro',
      paddleTennis: 'intermediate',
      soccer: ''
    },
    bio: 'Former college tennis player, always looking for a match!'
  },
  {
    name: 'Mike Davis',
    email: 'mike@example.com',
    password: 'password123',
    region: 'Chicago',
    skillLevels: {
      golf: 'beginner',
      tennis: '',
      paddleTennis: 'advanced',
      soccer: 'pro'
    },
    bio: 'Soccer enthusiast and paddle tennis addict.'
  },
  {
    name: 'Emily Brown',
    email: 'emily@example.com',
    password: 'password123',
    region: 'Miami',
    skillLevels: {
      golf: 'pro',
      tennis: 'intermediate',
      paddleTennis: '',
      soccer: 'beginner'
    },
    bio: 'Golf is my passion!'
  }
];

const getNextWeekDate = (daysFromNow) => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date;
};

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Game.deleteMany({});
    console.log('Cleared existing data');

    // Create users
    const createdUsers = await User.create(sampleUsers);
    console.log(`Created ${createdUsers.length} users`);

    // Create sample games
    const sampleGames = [
      {
        sport: 'tennis',
        title: 'Weekend Tennis Match',
        description: 'Looking for doubles partners for a friendly match. All skill levels welcome!',
        date: getNextWeekDate(2),
        time: '10:00',
        location: {
          venue: 'Central Park Tennis Courts',
          address: '59th St & 5th Ave',
          region: 'New York'
        },
        skillLevel: 'all',
        maxPlayers: 4,
        host: createdUsers[0]._id,
        currentPlayers: [createdUsers[0]._id]
      },
      {
        sport: 'golf',
        title: 'Morning Golf Round',
        description: 'Early morning 18 holes. Intermediate players preferred.',
        date: getNextWeekDate(3),
        time: '07:00',
        location: {
          venue: 'Pebble Beach Golf Links',
          address: '1700 17 Mile Dr',
          region: 'Los Angeles'
        },
        skillLevel: 'intermediate',
        maxPlayers: 4,
        host: createdUsers[3]._id,
        currentPlayers: [createdUsers[3]._id, createdUsers[1]._id]
      },
      {
        sport: 'soccer',
        title: '5v5 Soccer Game',
        description: 'Quick 5-a-side game after work. Bring your own water!',
        date: getNextWeekDate(1),
        time: '18:00',
        location: {
          venue: 'Lincoln Park Soccer Fields',
          address: '2045 N Lincoln Park West',
          region: 'Chicago'
        },
        skillLevel: 'all',
        maxPlayers: 10,
        host: createdUsers[2]._id,
        currentPlayers: [createdUsers[2]._id]
      },
      {
        sport: 'paddleTennis',
        title: 'Paddle Tennis Beginners Welcome',
        description: 'New to paddle tennis? Join us for a fun intro session!',
        date: getNextWeekDate(4),
        time: '14:00',
        location: {
          venue: 'Pacific Paddle Club',
          address: '500 Ocean Blvd',
          region: 'Miami'
        },
        skillLevel: 'beginner',
        maxPlayers: 4,
        host: createdUsers[0]._id,
        currentPlayers: [createdUsers[0]._id]
      },
      {
        sport: 'tennis',
        title: 'Advanced Singles Practice',
        description: 'Looking for competitive players for intense singles practice.',
        date: getNextWeekDate(5),
        time: '09:00',
        location: {
          venue: 'UCLA Tennis Center',
          address: '405 Hilgard Ave',
          region: 'Los Angeles'
        },
        skillLevel: 'advanced',
        maxPlayers: 2,
        host: createdUsers[1]._id,
        currentPlayers: [createdUsers[1]._id]
      },
      {
        sport: 'golf',
        title: 'Weekend Golf Outing',
        description: 'Casual round of golf. All skill levels welcome!',
        date: getNextWeekDate(6),
        time: '08:30',
        location: {
          venue: 'Trump Golf Links',
          address: '500 Trump Links Dr',
          region: 'New York'
        },
        skillLevel: 'all',
        maxPlayers: 4,
        host: createdUsers[0]._id,
        currentPlayers: [createdUsers[0]._id, createdUsers[3]._id]
      },
      {
        sport: 'soccer',
        title: 'Pro Level Pickup Game',
        description: 'Competitive 7v7 game. Pro and advanced players only.',
        date: getNextWeekDate(2),
        time: '19:30',
        location: {
          venue: 'Soldier Field',
          address: '1410 Special Olympics Dr',
          region: 'Chicago'
        },
        skillLevel: 'pro',
        maxPlayers: 14,
        host: createdUsers[2]._id,
        currentPlayers: [createdUsers[2]._id]
      },
      {
        sport: 'paddleTennis',
        title: 'Paddle Tennis Tournament Prep',
        description: 'Getting ready for the local tournament. Advanced players welcome.',
        date: getNextWeekDate(7),
        time: '16:00',
        location: {
          venue: 'Venice Beach Paddle Courts',
          address: '1800 Ocean Front Walk',
          region: 'Los Angeles'
        },
        skillLevel: 'advanced',
        maxPlayers: 4,
        host: createdUsers[2]._id,
        currentPlayers: [createdUsers[2]._id]
      }
    ];

    const createdGames = await Game.create(sampleGames);
    console.log(`Created ${createdGames.length} games`);

    console.log('\n✅ Database seeded successfully!');
    console.log('\nTest Accounts:');
    console.log('──────────────────────────────────');
    sampleUsers.forEach(user => {
      console.log(`Email: ${user.email}`);
      console.log(`Password: ${user.password}`);
      console.log('──────────────────────────────────');
    });

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
