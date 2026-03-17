import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { supabase } from "./lib/supabase";
import authRoutes from "./routes/auth";
import providersRoutes from "./routes/providers";
import appointmentsRoutes from "./routes/appointments";
import consultationRoutes from "./routes/consultationnotes";
import messagesRoutes from "./routes/messages";
import healthlogsRoutes from "./routes/healthlogs";
import adminRoutes from "./routes/admin";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use("/auth", authRoutes);
app.use("/providers", providersRoutes);
app.use("/appointments", appointmentsRoutes);
app.use("/consultationnotes", consultationRoutes);
app.use("/messages", messagesRoutes);
app.use("/healthlogs", healthlogsRoutes);
app.use("/admin", adminRoutes);

app.get("/", (req, res) => {
  res.send("JanoMed Backend Running");
});
app.get("/test-db", async (req, res) => {
  const { data, error } = await supabase
    .from("test")
    .select("*");

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  res.json(data);
});

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});