import express from "express";
import dotenv from "dotenv/config.js";
import { serve } from "inngest/express";
import { inngest , functions } from "./inngest/index.js";

const app = express();
app.use(express.json());
app.use("/api/inngest", serve({client: inngest , functions}));

app.get("/health", (req, res) => {
    res.send("Server is healthy");
});
app.listen(3000, () => {
    console.log("Server is running on port 3000");
});