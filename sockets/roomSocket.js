// sockets/roomSocket.js
export default function roomSocket(io) {
  io.on("connection", (socket) => {
    console.log("🔌 User connected:", socket.id);

    socket.on("createRoom", (roomData) => {
      socket.join(roomData.code);
      io.emit("roomCreated", roomData); // notify everyone
    });

    socket.on("joinRoom", ({ code, user }) => {
      socket.join(code);
      io.to(code).emit("userJoined", user); // notify room members
    });

    socket.on("disconnect", () => {
      console.log("❌ User disconnected:", socket.id);
    });
  });
}
