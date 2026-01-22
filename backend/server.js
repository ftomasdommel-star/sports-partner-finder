const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");

// Load env vars
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "Sports Partner Finder API is running" });
});

const PORT = process.env.PORT || 5000;

// Seed demo data
const seedDemoData = async () => {
    const User = require("./models/User");
    const Game = require("./models/Game");

    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) {
        console.log("📊 Database already has data, skipping seed.");
        return;
    }

    console.log("🌱 Seeding demo data...");

    const sampleUsers = [
        {
            name: "John Smith",
            email: "john@example.com",
            password: "password123",
            region: "New York",
            skillLevels: {
                golf: "intermediate",
                tennis: "advanced",
                paddleTennis: "beginner",
                soccer: "intermediate",
            },
            bio: "Love playing sports on weekends!",
        },
        {
            name: "Sarah Johnson",
            email: "sarah@example.com",
            password: "password123",
            region: "Los Angeles",
            skillLevels: {
                golf: "advanced",
                tennis: "pro",
                paddleTennis: "intermediate",
                soccer: "",
            },
            bio: "Former college tennis player!",
        },
        {
            name: "Mike Davis",
            email: "mike@example.com",
            password: "password123",
            region: "Chicago",
            skillLevels: {
                golf: "beginner",
                tennis: "",
                paddleTennis: "advanced",
                soccer: "pro",
            },
            bio: "Soccer enthusiast and paddle tennis addict.",
        },
        {
            name: "Emily Brown",
            email: "emily@example.com",
            password: "password123",
            region: "Miami",
            skillLevels: {
                golf: "pro",
                tennis: "intermediate",
                paddleTennis: "",
                soccer: "beginner",
            },
            bio: "Golf is my passion!",
        },
    ];

    const getNextDate = (days) => {
        const date = new Date();
        date.setDate(date.getDate() + days);
        return date;
    };

    try {
        const users = await User.create(sampleUsers);

        const sampleGames = [
            {
                sport: "tennis",
                title: "Weekend Tennis Match",
                description:
                    "Looking for doubles partners. All skill levels welcome!",
                date: getNextDate(2),
                time: "10:00",
                location: {
                    venue: "Central Park Tennis Courts",
                    address: "59th St & 5th Ave",
                    region: "New York",
                },
                skillLevel: "all",
                maxPlayers: 4,
                host: users[0]._id,
                currentPlayers: [users[0]._id],
            },
            {
                sport: "golf",
                title: "Morning Golf Round",
                description:
                    "Early morning 18 holes. Intermediate players preferred.",
                date: getNextDate(3),
                time: "07:00",
                location: {
                    venue: "Pebble Beach Golf Links",
                    address: "1700 17 Mile Dr",
                    region: "Los Angeles",
                },
                skillLevel: "intermediate",
                maxPlayers: 4,
                host: users[3]._id,
                currentPlayers: [users[3]._id, users[1]._id],
            },
            {
                sport: "soccer",
                title: "5v5 Soccer Game",
                description: "Quick 5-a-side game after work!",
                date: getNextDate(1),
                time: "18:00",
                location: {
                    venue: "Lincoln Park Soccer Fields",
                    address: "2045 N Lincoln Park West",
                    region: "Chicago",
                },
                skillLevel: "all",
                maxPlayers: 10,
                host: users[2]._id,
                currentPlayers: [users[2]._id],
            },
            {
                sport: "paddleTennis",
                title: "Paddle Tennis Beginners Welcome",
                description: "New to paddle tennis? Join us!",
                date: getNextDate(4),
                time: "14:00",
                location: {
                    venue: "Pacific Paddle Club",
                    address: "500 Ocean Blvd",
                    region: "Miami",
                },
                skillLevel: "beginner",
                maxPlayers: 4,
                host: users[0]._id,
                currentPlayers: [users[0]._id],
            },
            {
                sport: "tennis",
                title: "Advanced Singles Practice",
                description: "Looking for competitive players.",
                date: getNextDate(5),
                time: "09:00",
                location: {
                    venue: "UCLA Tennis Center",
                    address: "405 Hilgard Ave",
                    region: "Los Angeles",
                },
                skillLevel: "advanced",
                maxPlayers: 2,
                host: users[1]._id,
                currentPlayers: [users[1]._id],
            },
            {
                sport: "soccer",
                title: "Pro Level Pickup Game",
                description: "Competitive 7v7 game.",
                date: getNextDate(2),
                time: "19:30",
                location: {
                    venue: "Soldier Field",
                    address: "1410 Special Olympics Dr",
                    region: "Chicago",
                },
                skillLevel: "pro",
                maxPlayers: 14,
                host: users[2]._id,
                currentPlayers: [users[2]._id],
            },
        ];

        await Game.create(sampleGames);

        console.log("✅ Demo data created!");
        console.log("\n📋 Test Accounts (password: password123):");
        console.log("   - john@example.com");
        console.log("   - sarah@example.com");
        console.log("   - mike@example.com");
        console.log("   - emily@example.com\n");
    } catch (error) {
        console.error("Error seeding data:", error.message);
    }
};

// Start server
const startServer = async () => {
    try {
        const dbConnected = await connectDB();

        if (dbConnected) {
            // Routes
            app.use("/api/auth", require("./routes/auth"));
            app.use("/api/games", require("./routes/games"));

            // Seed demo data
            await seedDemoData();

            console.log("✅ API routes loaded");
        } else {
            app.use("/api/*", (req, res) => {
                res.status(503).json({
                    message: "Database not available.",
                    help: "Check console for details.",
                });
            });
        }

        // Error handling
        app.use((err, req, res, next) => {
            console.error("Error:", err.message);
            res.status(500).json({
                message: err.message || "Something went wrong!",
            });
        });

        app.listen(PORT, () => {
            console.log(`🚀 Server running on http://localhost:${PORT}`);
            console.log(`   Frontend: http://localhost:3000\n`);
        });
    } catch (error) {
        console.error("Failed to start server:", error.message);
        process.exit(1);
    }
};

startServer();
