import express from "express";
import { supabase } from "../lib/supabase";
import { verifyToken } from "../middleware/auth";

const router = express.Router();

// Doctor adds consultation note
router.post("/", verifyToken, async (req, res) => {
  const user = (req as any).user;
  const { appointment_id, note_text } = req.body;

  // only doctor allowed
  if (user.role !== "doctor") {
    return res.status(403).json({ error: "Only doctors can add notes" });
  }

  // get provider_id
  const { data: provider, error: providerError } = await supabase
    .from("providers")
    .select("provider_id")
    .eq("user_id", user.id)
    .single();

  if (providerError || !provider) {
    return res.status(400).json({ error: "Provider not found" });
  }

  // OPTIONAL: check appointment belongs to doctor
  const { data: appointment } = await supabase
    .from("appointments")
    .select("*")
    .eq("appointment_id", appointment_id)
    .single();

  if (!appointment || appointment.provider_id !== provider.provider_id) {
    return res.status(403).json({ error: "Not allowed" });
  }
if (appointment.status !== "confirmed" && appointment.status !== "completed") {
  return res.status(400).json({
    error: "Appointment must be confirmed before adding notes"
  });
}
  // insert note
  const { data, error } = await supabase
    .from("consultationnotes")
    .insert([
      {
        appointment_id,
        provider_id: provider.provider_id,
        note_text
      }
    ])
    .select();

  if (error) return res.status(400).json({ error });

  res.json(data);
});

// View notes (patient or doctor)
router.get("/:appointment_id", verifyToken, async (req, res) => {
  const { appointment_id } = req.params;

  const { data, error } = await supabase
    .from("consultationnotes")
    .select("*")
    .eq("appointment_id", appointment_id);

  if (error) return res.status(400).json({ error });

  res.json(data);
});

export default router;