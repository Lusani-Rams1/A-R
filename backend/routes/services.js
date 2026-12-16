const express = require("express");
const router = express.Router();

const db = require("../config/db");

// GET all active services
router.get("/", async (req, res) => {
    try {
        const [services] = await db.query(
            `SELECT service_id, service_name, description
             FROM services
             WHERE is_active = TRUE
             ORDER BY service_id ASC`
        );

        res.status(200).json({
            status: "success",
            total: services.length,
            services: services
        });

    } catch (error) {
        console.error("Services API error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Unable to retrieve services."
        });
    }
});

module.exports = router;
