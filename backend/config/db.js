const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

let mongoServer = null;

const connectDB = async () => {
    try {
        let uri = process.env.MONGODB_URI;
        let useMemory = false;

        // Try external MongoDB first if configured (e.g., Atlas)
        if (uri && !uri.includes("localhost") && !uri.includes("127.0.0.1")) {
            console.log("Attempting to connect to MongoDB...");
            try {
                const conn = await mongoose.connect(uri, {
                    serverSelectionTimeoutMS: 5000,
                });
                console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
                return true;
            } catch (err) {
                console.log(
                    "⚠️  Could not connect to external MongoDB:",
                    err.message,
                );
                useMemory = true;
            }
        } else {
            useMemory = true;
        }

        // Use in-memory MongoDB as fallback
        if (useMemory) {
            console.log(
                "🔄 Starting in-memory MongoDB server (this may take a moment)...",
            );
            mongoServer = await MongoMemoryServer.create();
            uri = mongoServer.getUri();

            const conn = await mongoose.connect(uri);
            console.log(`✅ In-Memory MongoDB Connected`);
            console.log("📝 Note: Data will be lost when the server stops.\n");
            console.log(
                '💡 Tip: Run "npm run seed" in another terminal to add sample data.\n',
            );
        }

        return true;
    } catch (error) {
        console.error("❌ MongoDB Connection Error:", error.message);
        return false;
    }
};

module.exports = connectDB;
