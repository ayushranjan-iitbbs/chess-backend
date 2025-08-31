import express from "express";
import Room from "../models/Room.js";

const router = express.Router();

// Create a new room
router.post("/create", async (req, res) => {
  try {
    const { name, createdBy } = req.body;
    const room = new Room({ name, createdBy, participants: [createdBy] });
    await room.save();
    res.json(room);
  } catch (err) {
    console.error("❌ Error creating room:", err);
    res.status(500).json({ error: err.message });
  }
});

// Join an existing room
router.post("/join", async (req, res) => {
  try {
    const { roomId, userId } = req.body;
    const room = await Room.findById(roomId);
    if (!room) return res.status(404).json({ msg: "Room not found" });

    if (!room.participants.includes(userId)) {
      room.participants.push(userId);
      await room.save();
    }

    res.json(room);
  } catch (err) {
    console.error("❌ Error joining room:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get all rooms
router.get("/", async (req, res) => {
  try {
    const rooms = await Room.find()
      .populate("participants", "username email")
      .populate("createdBy", "username email");
    res.json(rooms);
  } catch (err) {
    console.error("❌ Error fetching rooms:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get a single room by ID 
router.get("/:id", async (req, res) => {
  try {
    const room = await Room.findById(req.params.id)
      .populate("participants", "username email")
      .populate("createdBy", "username email");

    if (!room) {
      return res.status(404).json({ msg: "Room not found" });
    }

    res.json(room);
  } catch (err) {
    console.error("❌ Error fetching room:", err);
    res.status(500).json({ error: err.message });
  }
});

// Remove a user from a room
router.delete("/:roomId/:userId", async (req, res) => {
  try {
    const { roomId, userId } = req.params;
    const room = await Room.findById(roomId);
    if (!room) return res.status(404).json({ msg: "Room not found" });

    room.participants = room.participants.filter(
      (participant) => participant.toString() !== userId
    );
    await room.save();

    res.json({ msg: "User removed from room", room });
  } catch (err) {
    console.error("❌ Error removing user:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
