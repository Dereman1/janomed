import express, { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { supabase } from "../lib/supabase";

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET as string;

// ================= REGISTER =================
router.post("/register", async (req: Request, res: Response) => {
  try {
    const { email, password, role } = req.body;

    // ✅ validation
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const allowedRoles = ["patient", "doctor"];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ error: "Invalid role" });
    }

    //  prevent admin creation
    if (role === "admin") {
      return res.status(403).json({ error: "Cannot register as admin" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // ✅ insert user
    const { data: userData, error } = await supabase
      .from("users")
      .insert([
        {
          email,
          password_hash: hashedPassword,
          role: role === "doctor" ? "pending_doctor" : "patient",
        },
      ])
      .select()
      .single();

    if (error || !userData) {
      return res.status(400).json({ error: error?.message || "User creation failed" });
    }

    // ✅ create provider if doctor
    if (userData.role === "pending_doctor") {
      const { error: providerError } = await supabase
        .from("providers")
        .insert([
          {
            user_id: userData.id,
            is_approved: false,
          },
        ]);

      if (providerError) {
        // rollback user
        await supabase.from("users").delete().eq("id", userData.id);
        return res.status(400).json({ error: providerError.message });
      }
    }

    // ✅ success response
    res.status(201).json({
      message: "User registered successfully",
      user: userData,
    });

  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// ================= LOGIN =================
router.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", email)
      .single();

    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    const valid = await bcrypt.compare(password, user.password_hash);

    if (error ||!valid) {
      return res.status(401).json({ error: "Invalid password" });
    }
if (user.role === "pending_doctor") {
  const { data: provider } = await supabase
    .from("providers")
    .select("is_approved")
    .eq("user_id", user.id)
    .single();

  if (!provider?.is_approved) {
    return res.status(403).json({ error: "Doctor not approved yet" });
  }
}
    const token = jwt.sign(
      { id: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ token });

  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;