import mongoose from "mongoose";

 
function generateRoomCode(length = 6) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

const roomSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    code: { type: String, unique: true, index: true }, // join code
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

// Auto-generate a unique code if missing
roomSchema.pre("save", async function (next) {
  if (this.code) return next();

  let code;
  let exists = true;

  while (exists) {
    code = generateRoomCode();
    exists = await mongoose.model("Room").exists({ code });
  }

  this.code = code;
  next();
});

export default mongoose.model("Room", roomSchema);
