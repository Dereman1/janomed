import express from "express";
import { supabase } from "../lib/supabase";
import { verifyToken } from "../middleware/auth";

const router = express.Router();

// Send message
router.post("/", verifyToken, async (req, res) => {
  const user = (req as any).user;
  const { receiver_id, message_text } = req.body;

  const { data, error } = await supabase
    .from("messages")
    .insert([
      {
        sender_id: user.id,
        receiver_id,
        message_text
      }
    ])
    .select();

  if (error) return res.status(400).json({ error });

  res.json(data);
});

// Get conversation between two users
router.get("/:userId", verifyToken, async (req, res) => {
  const user = (req as any).user;
  const { userId } = req.params;

  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .or(`and(sender_id.eq.${user.id},receiver_id.eq.${userId}),and(sender_id.eq.${userId},receiver_id.eq.${user.id})`)
    .order("timestamp", { ascending: true });

  if (error) return res.status(400).json({ error });

  res.json(data);
});

export default router;