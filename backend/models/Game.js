const mongoose = require("mongoose");

const gameSchema = new mongoose.Schema({
    sport: {
        type: String,
        required: [true, "Please specify the sport"],
        enum: ["golf", "tennis", "paddleTennis", "soccer"],
    },
    title: {
        type: String,
        required: [true, "Please provide a title"],
        trim: true,
        maxlength: [100, "Title cannot be more than 100 characters"],
    },
    description: {
        type: String,
        maxlength: [500, "Description cannot be more than 500 characters"],
        default: "",
    },
    date: {
        type: Date,
        required: [true, "Please provide a date"],
    },
    time: {
        type: String,
        required: [true, "Please provide a time"],
    },
    location: {
        venue: {
            type: String,
            required: [true, "Please provide a venue name"],
        },
        address: {
            type: String,
            required: [true, "Please provide an address"],
        },
        region: {
            type: String,
            required: [true, "Please provide a region"],
        },
    },
    skillLevel: {
        type: String,
        required: [true, "Please specify skill level"],
        enum: ["beginner", "intermediate", "advanced", "pro", "all"],
    },
    maxPlayers: {
        type: Number,
        required: [true, "Please specify maximum players"],
        min: [2, "Minimum 2 players required"],
        max: [22, "Maximum 22 players allowed"],
    },
    currentPlayers: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    ],
    pendingPlayers: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    ],
    host: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    status: {
        type: String,
        enum: ["open", "full", "cancelled", "completed"],
        default: "open",
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

// Update status when players join
gameSchema.pre("save", function () {
    if (this.currentPlayers.length >= this.maxPlayers) {
        this.status = "full";
    } else if (
        this.status === "full" &&
        this.currentPlayers.length < this.maxPlayers
    ) {
        this.status = "open";
    }
});

module.exports = mongoose.model("Game", gameSchema);
