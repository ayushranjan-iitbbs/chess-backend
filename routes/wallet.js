import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = express.Router();

// Middleware: auth
function verifyToken(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token provided" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

// Apply referral points
router.post("/add-referral-points", verifyToken, async (req, res) => {
  try {
    const { referredBy } = req.body;
    const user = await User.findById(req.userId);

    if (!user) return res.status(404).json({ message: "User not found" });

    // Give +20 points to new user (only once)
    if (user.referredBy && !user.referralBonusClaimed) {
      user.points += 20;
      user.referralBonusClaimed = true;
      await user.save();
    }

    // Give +10 points to inviter
    if (referredBy) {
      const inviter = await User.findOne({ referralCode: referredBy });
      if (inviter) {
        inviter.points += 10;
        await inviter.save();
      }
    }

    res.json({ message: "Referral points updated" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get count of referred users
router.get("/referred-count/:userId", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const count = await User.countDocuments({ referredBy: user.referralCode });

    res.json({ count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

 
router.post("/update-skill", verifyToken, async (req, res) => {
  try {
    const { result } = req.body;  
    const user = await User.findById(req.userId);

    if (!user) return res.status(404).json({ message: "User not found" });

    if (result === "win") {
      user.skillScore += 20;
    } else if (result === "lose") {
      user.skillScore -= 15;
      if (user.skillScore < 0) user.skillScore = 0;
    }

    await user.save();

    res.json({ message: "Skill score updated", skillScore: user.skillScore });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
