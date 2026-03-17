import express from "express";
import { supabase } from "../lib/supabase";
import { verifyToken } from "../middleware/auth";

const router = express.Router();

// Patient books appointment
router.post("/", verifyToken, async (req, res) => {
  const { provider_id, appointment_time } = req.body;
  const user = (req as any).user;

  const { data, error } = await supabase
    .from("appointments")
    .insert([
      {
        patient_id: user.id,
        provider_id,
        appointment_time,
        status: "pending"
      }
    ])
    .select();

  if (error) return res.status(400).json({ error });

  res.json(data);
});

// Doctor approves appointment
router.patch("/:id/confirm", verifyToken, async (req, res) => {
  const user = (req as any).user;

  // check role
  if (user.role !== "doctor") {
    return res.status(403).json({ error: "Only doctors can confirm" });
  }

  // get provider_id
  const { data: provider } = await supabase
    .from("providers")
    .select("provider_id")
    .eq("user_id", user.id)
    .single();
if (!provider) {
    return res.status(400).json({ error: "Provider not found" });
  }
  const { data, error } = await supabase
    .from("appointments")
    .update({ status: "confirmed" })
    .eq("appointment_id", req.params.id)
    .eq("provider_id", provider.provider_id) // ensure doctor owns it
    .select();

  if (error) return res.status(400).json({ error });

  res.json(data);
});

// Patient view appointments
router.get("/patient", verifyToken, async (req, res) => {
  const user = (req as any).user;

  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .eq("patient_id", user.id);

  if (error) return res.status(400).json({ error });

  res.json(data);
});

// Doctor view appointments
router.get("/doctor", verifyToken, async (req, res) => {
  const user = (req as any).user;

  // STEP 1: get provider_id from providers table
  const { data: provider, error: providerError } = await supabase
    .from("providers")
    .select("provider_id")
    .eq("user_id", user.id)
    .single();

  if (providerError || !provider) {
    return res.status(400).json({ error: "Provider not found" });
  }

  // STEP 2: fetch appointments using provider_id
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .eq("provider_id", provider.provider_id);

  if (error) return res.status(400).json({ error });

  res.json(data);
});

// Cancel appointment (patient or doctor)
router.patch("/:id/cancel", verifyToken, async (req, res) => {
  const user = (req as any).user;
  const { id } = req.params;

  // get appointment
  const { data: appointment, error: fetchError } = await supabase
    .from("appointments")
    .select("*")
    .eq("appointment_id", id)
    .single();

  if (fetchError || !appointment) {
    return res.status(404).json({ error: "Appointment not found" });
  }

  // allow only owner (patient or doctor)
  if (
    appointment.patient_id !== user.id
  ) {
    // check if doctor owns it
    const { data: provider } = await supabase
      .from("providers")
      .select("provider_id")
      .eq("user_id", user.id)
      .single();

    if (!provider || provider.provider_id !== appointment.provider_id) {
      return res.status(403).json({ error: "Not allowed" });
    }
  }

  // update status
  const { data, error } = await supabase
    .from("appointments")
    .update({ status: "cancelled" })
    .eq("appointment_id", id)
    .select();

  if (error) return res.status(400).json({ error });

  res.json(data);
});
// Doctor completes appointment
router.patch("/:id/complete", verifyToken, async (req, res) => {
  const user = (req as any).user;
  const { id } = req.params;

  // only doctor allowed
  if (user.role !== "doctor") {
    return res.status(403).json({ error: "Only doctors can complete" });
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

  // update status
  const { data, error } = await supabase
    .from("appointments")
    .update({ status: "completed" })
    .eq("appointment_id", id)
    .eq("provider_id", provider.provider_id)
    .select();

  if (error) return res.status(400).json({ error });

  res.json(data);
});
export default router;