
const express = require("express");
const router = express.Router();

const db = require("../config/db");
const verifyAdmin = require("../middleware/verifyAdmin");

// ============================================
// GET ALL QUOTATION FOLLOW-UPS
// GET /api/admin/follow-ups
// ============================================

router.get("/", verifyAdmin, async (req, res) => {
    try {
        const { status, search } = req.query;

        let sql = `
            SELECT
                f.follow_up_id,
                f.quotation_id,
                f.admin_id,
                f.follow_up_date,
                f.follow_up_note,
                f.response_status,
                f.created_at,
                f.updated_at,

                q.quotation_reference,
                q.status AS quotation_status,

                c.customer_id,
                c.full_name AS customer_name,
                c.email,
                c.phone,

                e.event_type,
                e.event_date,

                a.full_name AS admin_name

            FROM quotation_follow_ups f

            JOIN quotations q
                ON f.quotation_id = q.quotation_id

            JOIN events e
                ON q.event_id = e.event_id

            JOIN customers c
                ON e.customer_id = c.customer_id

            LEFT JOIN admin_users a
                ON f.admin_id = a.admin_id

            WHERE 1 = 1
        `;

        const params = [];

        if (status) {
            sql += ` AND f.response_status = ?`;
            params.push(status);
        }

        if (search) {
            sql += `
                AND (
                    c.full_name LIKE ?
                    OR c.email LIKE ?
                    OR q.quotation_reference LIKE ?
                )
            `;

            const searchValue = `%${search.trim()}%`;

            params.push(
                searchValue,
                searchValue,
                searchValue
            );
        }

        sql += `
            ORDER BY
                CASE
                    WHEN f.response_status = 'Completed' THEN 1
                    ELSE 0
                END,
                f.follow_up_date ASC
        `;

        const [followUps] = await db.query(sql, params);

        res.status(200).json({
            status: "success",
            total: followUps.length,
            followUps
        });

    } catch (error) {
        console.error("Retrieve follow-ups error:", error);

        res.status(500).json({
            status: "error",
            message: "Unable to retrieve follow-ups."
        });
    }
});

// ============================================
// CREATE A FOLLOW-UP
// POST /api/admin/follow-ups
// ============================================

router.post("/", verifyAdmin, async (req, res) => {
    try {
        const {
            quotationId,
            followUpDate,
            followUpNote
        } = req.body;

        const quotationID = Number(quotationId);

        if (
            !Number.isInteger(quotationID) ||
            quotationID < 1
        ) {
            return res.status(400).json({
                status: "error",
                message: "A valid quotation ID is required."
            });
        }

        if (
            typeof followUpDate !== "string" ||
            !followUpDate.trim() ||
            Number.isNaN(Date.parse(followUpDate))
        ) {
            return res.status(400).json({
                status: "error",
                message: "A valid follow-up date is required."
            });
        }

        if (
            followUpNote !== undefined &&
            followUpNote !== null &&
            typeof followUpNote !== "string"
        ) {
            return res.status(400).json({
                status: "error",
                message: "Follow-up note must be text."
            });
        }

        const [quotations] = await db.query(
            `SELECT quotation_id
             FROM quotations
             WHERE quotation_id = ?`,
            [quotationID]
        );

        if (quotations.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Quotation not found."
            });
        }

        const [result] = await db.query(
            `INSERT INTO quotation_follow_ups (
                quotation_id,
                admin_id,
                follow_up_date,
                follow_up_note
            )
            VALUES (?, ?, ?, ?)`,
            [
                quotationID,
                req.admin.admin_id,
                followUpDate,
                followUpNote?.trim() || null
            ]
        );

        res.status(201).json({
            status: "success",
            message: "Follow-up scheduled successfully.",
            followUpId: result.insertId
        });

    } catch (error) {
        console.error("Create follow-up error:", error);

        res.status(500).json({
            status: "error",
            message: "Unable to schedule follow-up."
        });
    }
});

// ============================================
// UPDATE FOLLOW-UP STATUS
// PATCH /api/admin/follow-ups/:id/status
// ============================================

router.patch("/:id/status", verifyAdmin, async (req, res) => {
    try {
        const followUpId = Number(req.params.id);
        const { responseStatus } = req.body;

        const allowedStatuses = [
            "Pending",
            "Contacted",
            "Responded",
            "No Response",
            "Completed"
        ];

        if (
            !Number.isInteger(followUpId) ||
            followUpId < 1
        ) {
            return res.status(400).json({
                status: "error",
                message: "Invalid follow-up ID."
            });
        }

        if (!allowedStatuses.includes(responseStatus)) {
            return res.status(400).json({
                status: "error",
                message: "Invalid response status."
            });
        }

        const [result] = await db.query(
            `UPDATE quotation_follow_ups
             SET response_status = ?
             WHERE follow_up_id = ?`,
            [responseStatus, followUpId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Follow-up not found."
            });
        }

        res.status(200).json({
            status: "success",
            message: "Follow-up status updated successfully."
        });

    } catch (error) {
        console.error("Update follow-up status error:", error);

        res.status(500).json({
            status: "error",
            message: "Unable to update follow-up status."
        });
    }
});

// ============================================
// RESCHEDULE FOLLOW-UP
// PATCH /api/admin/follow-ups/:id/reschedule
// ============================================

router.patch("/:id/reschedule", verifyAdmin, async (req, res) => {
    try {
        const followUpId = Number(req.params.id);
        const { followUpDate } = req.body;

        if (
            !Number.isInteger(followUpId) ||
            followUpId < 1
        ) {
            return res.status(400).json({
                status: "error",
                message: "Invalid follow-up ID."
            });
        }

        if (
            typeof followUpDate !== "string" ||
            !followUpDate.trim() ||
            Number.isNaN(Date.parse(followUpDate))
        ) {
            return res.status(400).json({
                status: "error",
                message: "A valid follow-up date is required."
            });
        }

        const [result] = await db.query(
            `UPDATE quotation_follow_ups
             SET follow_up_date = ?
             WHERE follow_up_id = ?`,
            [followUpDate, followUpId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Follow-up not found."
            });
        }

        res.status(200).json({
            status: "success",
            message: "Follow-up rescheduled successfully."
        });

    } catch (error) {
        console.error("Reschedule follow-up error:", error);

        res.status(500).json({
            status: "error",
            message: "Unable to reschedule follow-up."
        });
    }
});

// ============================================
// DELETE FOLLOW-UP
// DELETE /api/admin/follow-ups/:id
// ============================================

router.delete("/:id", verifyAdmin, async (req, res) => {
    try {
        const followUpId = Number(req.params.id);

        if (
            !Number.isInteger(followUpId) ||
            followUpId < 1
        ) {
            return res.status(400).json({
                status: "error",
                message: "Invalid follow-up ID."
            });
        }

        const [result] = await db.query(
            `DELETE FROM quotation_follow_ups
             WHERE follow_up_id = ?`,
            [followUpId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Follow-up not found."
            });
        }

        res.status(200).json({
            status: "success",
            message: "Follow-up deleted successfully."
        });

    } catch (error) {
        console.error("Delete follow-up error:", error);

        res.status(500).json({
            status: "error",
            message: "Unable to delete follow-up."
        });
    }
});

module.exports = router;
