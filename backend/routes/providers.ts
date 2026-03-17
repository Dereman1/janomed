import express from "express";
import { supabase } from "../lib/supabase";
import { verifyToken } from "../middleware/auth";

const router = express.Router();

router.post("/", verifyToken, async (req, res) => {
  const { specialization, years_experience, license_number } = req.body;

  const user = (req as any).user;

  const { data, error } = await supabase
    .from("providers")
    .insert([
      {
        user_id: user.id,
        specialization,
        years_experience,
        license_number
      }
    ])
    .select();

  if (error) return res.status(400).json({ error });

  res.json(data);
});

router.get("/", async (req, res) => {
  const { data, error } = await supabase
    .from("providers")
    .select(`
      provider_id,
      specialization,
      years_experience,
      users (
        id,
        name,
        email
      )
    `);

  if (error) return res.status(400).json({ error });

  res.json(data);
});

router.get("/:id", async (req, res) => {
  const { id } = req.params;

  const { data, error } = await supabase
    .from("providers")
    .select("*")
    .eq("provider_id", id)
    .single();

  if (error) return res.status(400).json({ error });

  res.json(data);
});
router.get("/", async (req, res) => {
  const { data, error } = await supabase
    .from("providers")
    .select("*")
    .eq("is_approved", true);

  if (error) return res.status(400).json({ error });

  res.json(data);
});
export default router;