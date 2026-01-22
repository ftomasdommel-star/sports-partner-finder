const express = require("express");
const router = express.Router();
const { body, validationResult } = require("express-validator");
const Game = require("../models/Game");
const User = require("../models/User");
const { protect } = require("../middleware/auth");

// Skill level hierarchy for comparison (higher number = higher skill)
const skillLevelOrder = {
    beginner: 1,
    intermediate: 2,
    advanced: 3,
    pro: 4,
};

// Valid skill levels
const validSkillLevels = ["beginner", "intermediate", "advanced", "pro"];

// Compare user skill level vs game required level
// Returns: 'auto' for automatic approval, 'pending' for needs host approval, 'blocked' if user doesn't play
function getJoinStatus(userSkillLevel, gameSkillLevel) {
    // Normalize inputs - trim and convert to lowercase
    const normalizedUserLevel = userSkillLevel
        ? String(userSkillLevel).trim().toLowerCase()
        : "";
    const normalizedGameLevel = gameSkillLevel
        ? String(gameSkillLevel).trim().toLowerCase()
        : "";

    // If user has no skill level set for this sport ("don't play"), ALWAYS block them
    // Even for "all levels" games - you must play the sport to join
    if (
        !normalizedUserLevel ||
        !validSkillLevels.includes(normalizedUserLevel)
    ) {
        return "blocked";
    }

    // If game accepts all levels, auto approve (user already validated above)
    if (normalizedGameLevel === "all") {
        return "auto";
    }

    // Get numeric values for comparison
    const userLevel = skillLevelOrder[normalizedUserLevel];
    const gameLevel = skillLevelOrder[normalizedGameLevel];

    // Safety check - if game level is not valid, auto approve
    if (!gameLevel) {
        return "auto";
    }

    // If user level >= game level, auto approve (same or higher level)
    // If user level < game level, require host approval (lower level trying to join higher)
    return userLevel >= gameLevel ? "auto" : "pending";
}

// @route   GET /api/games
// @desc    Get all games with optional filters
// @access  Public
router.get("/", async (req, res) => {
    try {
        const { sport, skillLevel, region, status } = req.query;

        let query = {};

        if (sport) query.sport = sport;
        if (skillLevel) query.skillLevel = { $in: [skillLevel, "all"] };
        if (region) query["location.region"] = new RegExp(region, "i");
        if (status) query.status = status;
        else query.status = { $in: ["open", "full"] };

        // Only show future games
        query.date = { $gte: new Date().setHours(0, 0, 0, 0) };

        const games = await Game.find(query)
            .populate("host", "name region")
            .populate("currentPlayers", "name")
            .populate("pendingPlayers", "name")
            .sort({ date: 1, time: 1 });

        res.json(games);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

// @route   GET /api/games/:id
// @desc    Get single game
// @access  Public
router.get("/:id", async (req, res) => {
    try {
        const game = await Game.findById(req.params.id)
            .populate("host", "name email region skillLevels")
            .populate("currentPlayers", "name region skillLevels")
            .populate("pendingPlayers", "name region skillLevels");

        if (!game) {
            return res.status(404).json({ message: "Game not found" });
        }

        res.json(game);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

// @route   POST /api/games
// @desc    Create a new game
// @access  Private
router.post(
    "/",
    protect,
    [
        body("sport")
            .isIn(["golf", "tennis", "paddleTennis", "soccer"])
            .withMessage("Invalid sport"),
        body("title").trim().notEmpty().withMessage("Title is required"),
        body("date").notEmpty().withMessage("Date is required"),
        body("time").notEmpty().withMessage("Time is required"),
        body("location.venue")
            .trim()
            .notEmpty()
            .withMessage("Venue is required"),
        body("location.address")
            .trim()
            .notEmpty()
            .withMessage("Address is required"),
        body("location.region")
            .trim()
            .notEmpty()
            .withMessage("Region is required"),
        body("skillLevel")
            .isIn(["beginner", "intermediate", "advanced", "pro", "all"])
            .withMessage("Invalid skill level"),
        body("maxPlayers")
            .isInt({ min: 2, max: 22 })
            .withMessage("Max players must be between 2 and 22"),
    ],
    async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const {
                sport,
                title,
                description,
                date,
                time,
                location,
                skillLevel,
                maxPlayers,
            } = req.body;

            const game = await Game.create({
                sport,
                title,
                description: description || "",
                date,
                time,
                location,
                skillLevel,
                maxPlayers,
                host: req.user._id,
                currentPlayers: [req.user._id],
                pendingPlayers: [],
            });

            const populatedGame = await Game.findById(game._id)
                .populate("host", "name region")
                .populate("currentPlayers", "name")
                .populate("pendingPlayers", "name");

            res.status(201).json(populatedGame);
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: "Server error" });
        }
    },
);

// @route   POST /api/games/:id/join
// @desc    Join a game (may result in pending status based on skill level)
// @access  Private
router.post("/:id/join", protect, async (req, res) => {
    try {
        const game = await Game.findById(req.params.id);

        if (!game) {
            return res.status(404).json({ message: "Game not found" });
        }

        if (game.status !== "open") {
            return res
                .status(400)
                .json({ message: "This game is not available to join" });
        }

        // Check if user already joined
        if (game.currentPlayers.includes(req.user._id)) {
            return res
                .status(400)
                .json({ message: "You have already joined this game" });
        }

        // Check if user is already pending
        if (game.pendingPlayers && game.pendingPlayers.includes(req.user._id)) {
            return res
                .status(400)
                .json({ message: "Your request is already pending approval" });
        }

        // Check if game is full
        if (game.currentPlayers.length >= game.maxPlayers) {
            return res.status(400).json({ message: "This game is full" });
        }

        // Get user's skill level for this sport
        // req.user is already populated by auth middleware, but we need fresh data
        const user = await User.findById(req.user._id);

        // Get the user's skill level for this specific sport
        // Handle cases where skillLevels might be undefined or the sport key might not exist
        let userSkillLevel = "";
        if (
            user.skillLevels &&
            typeof user.skillLevels[game.sport] === "string"
        ) {
            userSkillLevel = user.skillLevels[game.sport];
        }

        // Debug logging
        console.log(
            `Join attempt: User ${user.name} (${userSkillLevel || "no level"}) trying to join ${game.sport} game requiring ${game.skillLevel}`,
        );

        // Determine if auto-approve, pending, or blocked based on skill level comparison
        const joinStatus = getJoinStatus(userSkillLevel, game.skillLevel);
        console.log(`Join status: ${joinStatus}`);

        if (joinStatus === "blocked") {
            // User doesn't play this sport - block them from joining
            return res.status(400).json({
                message: `You cannot join this game because you don't have a skill level set for this sport. Please update your profile to set your ${game.sport} skill level.`,
            });
        }

        if (joinStatus === "auto") {
            // Auto-approve: add directly to current players
            game.currentPlayers.push(req.user._id);
            await game.save();

            const populatedGame = await Game.findById(game._id)
                .populate("host", "name region")
                .populate("currentPlayers", "name")
                .populate("pendingPlayers", "name");

            res.json({ ...populatedGame.toObject(), joinStatus: "approved" });
        } else {
            // Pending: add to pending players, wait for host approval
            if (!game.pendingPlayers) {
                game.pendingPlayers = [];
            }
            game.pendingPlayers.push(req.user._id);
            await game.save();

            const populatedGame = await Game.findById(game._id)
                .populate("host", "name region")
                .populate("currentPlayers", "name")
                .populate("pendingPlayers", "name");

            res.json({
                ...populatedGame.toObject(),
                joinStatus: "pending",
                message:
                    "Your request to join is pending host approval since you have a lower skill level than required.",
            });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

// @route   POST /api/games/:id/approve/:userId
// @desc    Approve a pending player (host only)
// @access  Private
router.post("/:id/approve/:userId", protect, async (req, res) => {
    try {
        const game = await Game.findById(req.params.id);

        if (!game) {
            return res.status(404).json({ message: "Game not found" });
        }

        // Check if user is the host
        if (game.host.toString() !== req.user._id.toString()) {
            return res
                .status(403)
                .json({ message: "Only the host can approve players" });
        }

        // Check if pending player exists
        const pendingIndex = game.pendingPlayers.findIndex(
            (p) => p.toString() === req.params.userId,
        );

        if (pendingIndex === -1) {
            return res
                .status(404)
                .json({ message: "Player not found in pending list" });
        }

        // Check if game is full
        if (game.currentPlayers.length >= game.maxPlayers) {
            return res.status(400).json({
                message: "Game is full. Cannot approve more players.",
            });
        }

        // Move from pending to current players
        game.pendingPlayers.splice(pendingIndex, 1);
        game.currentPlayers.push(req.params.userId);
        await game.save();

        const populatedGame = await Game.findById(game._id)
            .populate("host", "name region")
            .populate("currentPlayers", "name")
            .populate("pendingPlayers", "name");

        res.json(populatedGame);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

// @route   POST /api/games/:id/reject/:userId
// @desc    Reject a pending player (host only)
// @access  Private
router.post("/:id/reject/:userId", protect, async (req, res) => {
    try {
        const game = await Game.findById(req.params.id);

        if (!game) {
            return res.status(404).json({ message: "Game not found" });
        }

        // Check if user is the host
        if (game.host.toString() !== req.user._id.toString()) {
            return res
                .status(403)
                .json({ message: "Only the host can reject players" });
        }

        // Remove from pending players
        const pendingIndex = game.pendingPlayers.findIndex(
            (p) => p.toString() === req.params.userId,
        );

        if (pendingIndex === -1) {
            return res
                .status(404)
                .json({ message: "Player not found in pending list" });
        }

        game.pendingPlayers.splice(pendingIndex, 1);
        await game.save();

        const populatedGame = await Game.findById(game._id)
            .populate("host", "name region")
            .populate("currentPlayers", "name")
            .populate("pendingPlayers", "name");

        res.json(populatedGame);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

// @route   POST /api/games/:id/cancel-request
// @desc    Cancel join request (for pending players)
// @access  Private
router.post("/:id/cancel-request", protect, async (req, res) => {
    try {
        const game = await Game.findById(req.params.id);

        if (!game) {
            return res.status(404).json({ message: "Game not found" });
        }

        // Check if user is in pending list
        const pendingIndex = game.pendingPlayers.findIndex(
            (p) => p.toString() === req.user._id.toString(),
        );

        if (pendingIndex === -1) {
            return res.status(400).json({
                message: "You do not have a pending request for this game",
            });
        }

        game.pendingPlayers.splice(pendingIndex, 1);
        await game.save();

        const populatedGame = await Game.findById(game._id)
            .populate("host", "name region")
            .populate("currentPlayers", "name")
            .populate("pendingPlayers", "name");

        res.json(populatedGame);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

// @route   POST /api/games/:id/leave
// @desc    Leave a game
// @access  Private
router.post("/:id/leave", protect, async (req, res) => {
    try {
        const game = await Game.findById(req.params.id);

        if (!game) {
            return res.status(404).json({ message: "Game not found" });
        }

        // Check if user is in the game
        if (!game.currentPlayers.includes(req.user._id)) {
            return res
                .status(400)
                .json({ message: "You are not in this game" });
        }

        // Host cannot leave (they should cancel instead)
        if (game.host.toString() === req.user._id.toString()) {
            return res.status(400).json({
                message: "Host cannot leave. Cancel the game instead.",
            });
        }

        game.currentPlayers = game.currentPlayers.filter(
            (player) => player.toString() !== req.user._id.toString(),
        );
        await game.save();

        const populatedGame = await Game.findById(game._id)
            .populate("host", "name region")
            .populate("currentPlayers", "name")
            .populate("pendingPlayers", "name");

        res.json(populatedGame);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

// @route   PUT /api/games/:id
// @desc    Update a game
// @access  Private (host only)
router.put("/:id", protect, async (req, res) => {
    try {
        let game = await Game.findById(req.params.id);

        if (!game) {
            return res.status(404).json({ message: "Game not found" });
        }

        // Check if user is the host
        if (game.host.toString() !== req.user._id.toString()) {
            return res
                .status(403)
                .json({ message: "Only the host can update this game" });
        }

        const {
            title,
            description,
            date,
            time,
            location,
            skillLevel,
            maxPlayers,
            status,
        } = req.body;

        if (title) game.title = title;
        if (description !== undefined) game.description = description;
        if (date) game.date = date;
        if (time) game.time = time;
        if (location) game.location = { ...game.location, ...location };
        if (skillLevel) game.skillLevel = skillLevel;
        if (maxPlayers) game.maxPlayers = maxPlayers;
        if (status) game.status = status;

        await game.save();

        const populatedGame = await Game.findById(game._id)
            .populate("host", "name region")
            .populate("currentPlayers", "name")
            .populate("pendingPlayers", "name");

        res.json(populatedGame);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

// @route   DELETE /api/games/:id
// @desc    Delete/Cancel a game
// @access  Private (host only)
router.delete("/:id", protect, async (req, res) => {
    try {
        const game = await Game.findById(req.params.id);

        if (!game) {
            return res.status(404).json({ message: "Game not found" });
        }

        // Check if user is the host
        if (game.host.toString() !== req.user._id.toString()) {
            return res
                .status(403)
                .json({ message: "Only the host can delete this game" });
        }

        await game.deleteOne();

        res.json({ message: "Game deleted successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

// @route   GET /api/games/user/my-games
// @desc    Get games user is participating in or has pending requests
// @access  Private
router.get("/user/my-games", protect, async (req, res) => {
    try {
        const games = await Game.find({
            $or: [
                { currentPlayers: req.user._id },
                { pendingPlayers: req.user._id },
            ],
        })
            .populate("host", "name region")
            .populate("currentPlayers", "name")
            .populate("pendingPlayers", "name")
            .sort({ date: 1, time: 1 });

        res.json(games);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
