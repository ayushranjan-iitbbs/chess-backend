import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  referralCode: { type: String, unique: true },
  referredBy: { type: String },
  points: { type: Number, default: 1000 },  
  skillScore: { type: Number, default: 1000 },  
  referralBonusClaimed: { type: Boolean, default: false },  
});

export default mongoose.model("User", userSchema);
