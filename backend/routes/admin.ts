import express from "express";
import { supabase } from "../lib/supabase";
import { verifyToken } from "../middleware/auth";

const router = express.Router();

// Middleware: only admin
const isAdmin = (req: any, res: any, next: any) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Admin only" });
  }
  next();
};

// Approve doctor account
router.patch("/providers/:id/approve", verifyToken, async (req, res) => {
  const user = (req as any).user;

  // only admin allowed
  if (user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }

  const { id } = req.params;

  const { data, error } = await supabase
    .from("providers")
    .update({ is_approved: true })
    .eq("provider_id", id)
    .select();

  if (error) return res.status(400).json({ error });

  res.json(data);
});

// View all appointments (monitor system)
router.get("/appointments", verifyToken, isAdmin, async (req, res) => {
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .order("appointment_time", { ascending: false });

  if (error) return res.status(400).json({ error });

  res.json(data);
});

export default router;