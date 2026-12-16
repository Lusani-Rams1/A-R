require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const db = require("./config/db");
const servicesRoutes = require("./routes/services");
const quotationsRoutes = require("./routes/quotations");
const adminAuthRoutes = require("./routes/adminAuth");

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api/services", servicesRoutes);
app.use("/api/quotations", quotationsRoutes);
app.use("/api/admin/auth", adminAuthRoutes);

// API welcome route
app.get("/", (req, res) => {
    res.json({
        status: "success",
        message: "Welcome to the A&R Events API!"
    });
});

// Database health check
app.get("/api/health", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.status(200).json({
            status: "success",
            message: "A&R Events API and database are connected!"
        });
    } catch (error) {
        console.error("Database connection error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Database connection failed."
        });
    }
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`A&R Events API running on port ${PORT}`);
});
