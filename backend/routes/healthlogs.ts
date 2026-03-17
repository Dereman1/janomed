import express from "express";
import { supabase } from "../lib/supabase";
import { verifyToken } from "../middleware/auth";

const router = express.Router();

// Add health log (patient only)
router.post("/", verifyToken, async (req, res) => {
  const user = (req as any).user;
  const { metric_type, value } = req.body;

  if (user.role !== "patient") {
    return res.status(403).json({ error: "Only patients can add health logs" });
  }

  const { data, error } = await supabase
    .from("healthlogs")
    .insert([
      {
        patient_id: user.id,
        metric_type,
        value
      }
    ])
    .select();

  if (error) return res.status(400).json({ error });

  res.json(data);
});

// Get patient logs
router.get("/", verifyToken, async (req, res) => {
  const user = (req as any).user;

  if (user.role !== "patient") {
    return res.status(403).json({ error: "Only patients can view logs" });
  }

  const { data, error } = await supabase
    .from("healthlogs")
    .select("*")
    .eq("patient_id", user.id)
    .order("recorded_at", { ascending: false });

  if (error) return res.status(400).json({ error });

  res.json(data);
});

export default router;