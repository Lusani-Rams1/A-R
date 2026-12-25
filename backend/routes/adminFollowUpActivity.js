
const express = require("express");
const router = express.Router();

const db = require("../config/db");
const verifyAdmin = require("../middleware/verifyAdmin");

// ============================================
// GET FOLLOW-UP ACTIVITY HISTORY
// GET /api/admin/follow-up-activity
// ============================================

router.get("/", verifyAdmin, async (req, res) => {
    try {
        const [activities] = await db.query(`
            SELECT
                h.activity_id,
                h.follow_up_id,
                h.admin_id,
                h.action_type,
                h.old_value,
                h.new_value,
                h.activity_description,
                h.created_at,
                COALESCE(a.full_name, 'Unknown admin') AS admin_name,
                h.quotation_reference,
                h.customer_name

            FROM quotation_follow_up_activity_history h

            LEFT JOIN admin_users a
                ON h.admin_id = a.admin_id

            ORDER BY h.created_at DESC, h.activity_id DESC
        `);

        res.status(200).json({
            status: "success",
            total: activities.length,
            activities
        });

    } catch (error) {
        console.error("Follow-up activity history error:", error);

        res.status(500).json({
            status: "error",
            message: "Unable to retrieve follow-up activity history."
        });
    }
});

module.exports = router;
