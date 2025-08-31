import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import { Server } from "socket.io";

import authRoutes from "./routes/auth.js";
import roomRoutes from "./routes/room.js";
import Room from "./models/Room.js";

dotenv.config();
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);

app.get("/", (req, res) => res.send("✅ API is running..."));

// MongoDB connection
mongoose
  .connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    console.log("✅ MongoDB connected");

    const server = createServer(app);

    const io = new Server(server, {
      cors: { origin: "*", methods: ["GET", "POST", "DELETE"] },
    });

    io.on("connection", (socket) => {
      console.log("🟢 New client connected:", socket.id);

      // CREATE ROOM
      socket.on("createRoom", async ({ roomName, userId }) => {
        try {
           
          const userRooms = await Room.find({ createdBy: userId }).sort({
            createdAt: 1,
          });
          if (userRooms.length >= 2) {
            const roomsToDelete = userRooms.length - 1;
            for (let i = 0; i < roomsToDelete; i++) {
              await Room.findByIdAndDelete(userRooms[i]._id);
            }
          }

          // Create new room
          const room = new Room({
            name: roomName,
            createdBy: new mongoose.Types.ObjectId(userId),
            participants: [new mongoose.Types.ObjectId(userId)],
          });
          await room.save();

           
          const populatedRoom = await Room.findById(room._id)
            .populate("participants", "username email")
            .populate("createdBy", "username email");

          socket.join(room._id.toString());
          socket.emit("roomCreated", populatedRoom);

          const rooms = await Room.find()
            .populate("participants", "username email")
            .populate("createdBy", "username email");
          io.emit("roomsUpdated", rooms);
        } catch (err) {
          console.error("❌ Error creating room:", err);
          socket.emit("error", "Failed to create room");
        }
      });

      // JOIN ROOM
      socket.on("joinRoom", async ({ roomId, userId }) => {
        try {
          const room = await Room.findById(roomId);
          if (!room) return socket.emit("error", "Room not found");

          const userObjectId = new mongoose.Types.ObjectId(userId);
          if (!room.participants.includes(userObjectId)) {
            room.participants.push(userObjectId);
            await room.save();
          }

          const populatedRoom = await Room.findById(roomId)
            .populate("participants", "username email")
            .populate("createdBy", "username email");

          socket.join(roomId);
          socket.emit("roomJoined", populatedRoom);
          io.to(roomId).emit("roomUpdated", populatedRoom);

          const rooms = await Room.find()
            .populate("participants", "username email")
            .populate("createdBy", "username email");
          io.emit("roomsUpdated", rooms);
        } catch (err) {
          console.error("❌ Error joining room:", err);
          socket.emit("error", "Failed to join room");
        }
      });

      // DELETE ROOM
      socket.on("deleteRoom", async ({ roomId, userId }) => {
        try {
          const room = await Room.findById(roomId);
          if (!room) return socket.emit("error", "Room not found");

          if (!room.createdBy || room.createdBy.toString() !== userId) {
            return socket.emit("error", "Not authorized to delete this room");
          }

          await Room.findByIdAndDelete(roomId);

          const rooms = await Room.find()
            .populate("participants", "username email")
            .populate("createdBy", "username email");
          io.emit("roomsUpdated", rooms);

          socket.emit("roomDeleted", { roomId });
        } catch (err) {
          console.error("❌ Error deleting room:", err);
          socket.emit("error", "Failed to delete room");
        }
      });

      // MESSAGING
      socket.on("sendMessage", ({ roomId, message }) => {
        io.to(roomId).emit("message", message);
      });

      socket.on("disconnect", () =>
        console.log("🔴 Client disconnected:", socket.id)
      );
    });

    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () =>
      console.log(`🚀 Server running on port ${PORT}`)
    );
  })
  .catch((err) => console.error("❌ MongoDB connection error:", err));
