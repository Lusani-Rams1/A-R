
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
        const [followUps] = await db.query(`
            SELECT
                f.follow_up_id,
                f.quotation_id,
                f.admin_id,
                f.follow_up_date,
                f.follow_up_note,
                f.response_status,
                q.quotation_reference,
                c.full_name AS customer_name,
                c.email,
                e.event_type,
                a.full_name AS admin_name,

                CASE
                    WHEN DATE(f.follow_up_date) < CURDATE()
                    AND f.response_status != 'Completed'
                    THEN 1
                    ELSE 0
                END AS is_overdue

            FROM quotation_follow_ups f

            JOIN quotations q
                ON f.quotation_id = q.quotation_id

            JOIN events e
                ON q.event_id = e.event_id

            JOIN customers c
                ON e.customer_id = c.customer_id

            JOIN admin_users a
                ON f.admin_id = a.admin_id

            ORDER BY f.follow_up_date ASC
        `);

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
    const connection = await db.getConnection();
    let transactionStarted = false;

    try {
        const {
            quotationId,
            followUpDate,
            followUpNote
        } = req.body;

        const quotationID = Number(quotationId);
        const adminId = req.admin.admin_id;

        if (!Number.isInteger(quotationID) || quotationID < 1) {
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

        const [quotations] = await connection.query(
            `SELECT
                q.quotation_id,
                q.quotation_reference,
                c.full_name AS customer_name
             FROM quotations q
             JOIN events e ON q.event_id = e.event_id
             JOIN customers c ON e.customer_id = c.customer_id
             WHERE q.quotation_id = ?`,
            [quotationID]
        );

        if (quotations.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Quotation not found."
            });
        }

        await connection.beginTransaction();
        transactionStarted = true;

        const note = followUpNote?.trim() || null;

        const [result] = await connection.query(
            `INSERT INTO quotation_follow_ups (
                quotation_id,
                admin_id,
                follow_up_date,
                follow_up_note
            )
            VALUES (?, ?, ?, ?)`,
            [
                quotationID,
                adminId,
                followUpDate,
                note
            ]
        );

        await connection.query(
            `INSERT INTO quotation_follow_up_activity_history (
                follow_up_id,
                admin_id,
                action_type,
                old_value,
                new_value,
                activity_description,
                quotation_reference,
                customer_name
            )
            VALUES (?, ?, 'Created', NULL, ?, ?, ?, ?)`,
            [
                result.insertId,
                adminId,
                followUpDate,
                "A new follow-up was scheduled.",
                quotations[0].quotation_reference,
                quotations[0].customer_name
            ]
        );

        await connection.commit();
        transactionStarted = false;

        res.status(201).json({
            status: "success",
            message: "Follow-up scheduled successfully. Activity history recorded.",
            followUpId: result.insertId
        });

    } catch (error) {
        if (transactionStarted) {
            await connection.rollback();
        }

        console.error("Create follow-up error:", error);

        res.status(500).json({
            status: "error",
            message: "Unable to schedule follow-up."
        });

    } finally {
        connection.release();
    }
});


// ============================================
// UPDATE FOLLOW-UP STATUS
// PATCH /api/admin/follow-ups/:id/status
// ============================================

router.patch("/:id/status", verifyAdmin, async (req, res) => {
    const connection = await db.getConnection();
    let transactionStarted = false;

    try {
        const followUpId = Number(req.params.id);
        const { responseStatus, followUpNote } = req.body;
        const adminId = req.admin.admin_id;

        const allowedStatuses = [
            "Pending",
            "Contacted",
            "Responded",
            "No Response",
            "Completed"
        ];

        if (!Number.isInteger(followUpId) || followUpId < 1) {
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

        await connection.beginTransaction();
        transactionStarted = true;

        const [followUps] = await connection.query(
            `SELECT
                f.response_status,
                f.follow_up_note,
                q.quotation_reference,
                c.full_name AS customer_name
             FROM quotation_follow_ups f
             JOIN quotations q ON f.quotation_id = q.quotation_id
             JOIN events e ON q.event_id = e.event_id
             JOIN customers c ON e.customer_id = c.customer_id
             WHERE f.follow_up_id = ?
             FOR UPDATE`,
            [followUpId]
        );

        if (followUps.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                status: "error",
                message: "Follow-up not found."
            });
        }

        const followUp = followUps[0];

        const oldStatus = followUp.response_status;
        const oldNote = followUp.follow_up_note;

        const newNote = followUpNote === undefined
            ? oldNote
            : (followUpNote?.trim() || null);

        const statusChanged = oldStatus !== responseStatus;
        const noteChanged = oldNote !== newNote;

        if (!statusChanged && !noteChanged) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(200).json({
                status: "success",
                message: "No follow-up changes were detected."
            });
        }

        await connection.query(
            `UPDATE quotation_follow_ups
             SET response_status = ?,
                 follow_up_note = ?
             WHERE follow_up_id = ?`,
            [responseStatus, newNote, followUpId]
        );

        if (statusChanged) {
            await connection.query(
                `INSERT INTO quotation_follow_up_activity_history (
                    follow_up_id,
                    admin_id,
                    action_type,
                    old_value,
                    new_value,
                    activity_description,
                    quotation_reference,
                    customer_name
                )
                VALUES (?, ?, 'Status Updated', ?, ?, ?, ?, ?)`,
                [
                    followUpId,
                    adminId,
                    oldStatus,
                    responseStatus,
                    `Follow-up status changed from ${oldStatus} to ${responseStatus}.`,
                    followUp.quotation_reference,
                    followUp.customer_name
                ]
            );
        }

        if (noteChanged) {
            await connection.query(
                `INSERT INTO quotation_follow_up_activity_history (
                    follow_up_id,
                    admin_id,
                    action_type,
                    old_value,
                    new_value,
                    activity_description,
                    quotation_reference,
                    customer_name
                )
                VALUES (?, ?, 'Note Updated', ?, ?, ?, ?, ?)`,
                [
                    followUpId,
                    adminId,
                    oldNote,
                    newNote,
                    "Follow-up note was updated.",
                    followUp.quotation_reference,
                    followUp.customer_name
                ]
            );
        }

        await connection.commit();
        transactionStarted = false;

        res.status(200).json({
            status: "success",
            message: "Follow-up status and note updated successfully. Activity history recorded.",
            statusChanged,
            noteChanged
        });

    } catch (error) {
        if (transactionStarted) {
            await connection.rollback();
        }

        console.error("Update follow-up status and note error:", error);

        res.status(500).json({
            status: "error",
            message: "Unable to update follow-up."
        });

    } finally {
        connection.release();
    }
});


// ============================================
// RESCHEDULE FOLLOW-UP
// PATCH /api/admin/follow-ups/:id/reschedule
// ============================================

router.patch("/:id/reschedule", verifyAdmin, async (req, res) => {
    const connection = await db.getConnection();
    let transactionStarted = false;

    try {
        const followUpId = Number(req.params.id);
        const { followUpDate } = req.body;
        const adminId = req.admin.admin_id;

        if (!Number.isInteger(followUpId) || followUpId < 1) {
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

        await connection.beginTransaction();
        transactionStarted = true;

        const [followUps] = await connection.query(
            `SELECT
                f.follow_up_date,
                q.quotation_reference,
                c.full_name AS customer_name
             FROM quotation_follow_ups f
             JOIN quotations q ON f.quotation_id = q.quotation_id
             JOIN events e ON q.event_id = e.event_id
             JOIN customers c ON e.customer_id = c.customer_id
             WHERE f.follow_up_id = ?
             FOR UPDATE`,
            [followUpId]
        );

        if (followUps.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                status: "error",
                message: "Follow-up not found."
            });
        }

        const followUp = followUps[0];
        const oldDate = followUp.follow_up_date;

        await connection.query(
            `UPDATE quotation_follow_ups
             SET follow_up_date = ?
             WHERE follow_up_id = ?`,
            [followUpDate, followUpId]
        );

        await connection.query(
            `INSERT INTO quotation_follow_up_activity_history (
                follow_up_id,
                admin_id,
                action_type,
                old_value,
                new_value,
                activity_description,
                quotation_reference,
                customer_name
            )
            VALUES (?, ?, 'Rescheduled', ?, ?, ?, ?, ?)`,
            [
                followUpId,
                adminId,
                oldDate,
                followUpDate,
                `Follow-up rescheduled from ${oldDate} to ${followUpDate}.`,
                followUp.quotation_reference,
                followUp.customer_name
            ]
        );

        await connection.commit();
        transactionStarted = false;

        res.status(200).json({
            status: "success",
            message: "Follow-up rescheduled successfully. Activity history recorded."
        });

    } catch (error) {
        if (transactionStarted) {
            await connection.rollback();
        }

        console.error("Reschedule follow-up error:", error);

        res.status(500).json({
            status: "error",
            message: "Unable to reschedule follow-up."
        });

    } finally {
        connection.release();
    }
});


// ============================================
// UPDATE FOLLOW-UP NOTE
// PATCH /api/admin/follow-ups/:id/note
// ============================================

router.patch("/:id/note", verifyAdmin, async (req, res) => {
    const connection = await db.getConnection();
    let transactionStarted = false;

    try {
        const followUpId = Number(req.params.id);
        const { followUpNote } = req.body;
        const adminId = req.admin.admin_id;

        if (!Number.isInteger(followUpId) || followUpId < 1) {
            return res.status(400).json({
                status: "error",
                message: "Invalid follow-up ID."
            });
        }

        if (
            followUpNote !== null &&
            typeof followUpNote !== "string"
        ) {
            return res.status(400).json({
                status: "error",
                message: "Follow-up note must be text."
            });
        }

        await connection.beginTransaction();
        transactionStarted = true;

        const [followUps] = await connection.query(
            `SELECT
                f.follow_up_note,
                q.quotation_reference,
                c.full_name AS customer_name
             FROM quotation_follow_ups f
             JOIN quotations q ON f.quotation_id = q.quotation_id
             JOIN events e ON q.event_id = e.event_id
             JOIN customers c ON e.customer_id = c.customer_id
             WHERE f.follow_up_id = ?
             FOR UPDATE`,
            [followUpId]
        );

        if (followUps.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                status: "error",
                message: "Follow-up not found."
            });
        }

        const followUp = followUps[0];

        const oldNote = followUp.follow_up_note;
        const newNote = followUpNote?.trim() || null;

        if (oldNote === newNote) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(200).json({
                status: "success",
                message: "Follow-up note has not changed."
            });
        }

        await connection.query(
            `UPDATE quotation_follow_ups
             SET follow_up_note = ?
             WHERE follow_up_id = ?`,
            [newNote, followUpId]
        );

        await connection.query(
            `INSERT INTO quotation_follow_up_activity_history (
                follow_up_id,
                admin_id,
                action_type,
                old_value,
                new_value,
                activity_description,
                quotation_reference,
                customer_name
            )
            VALUES (?, ?, 'Note Updated', ?, ?, ?, ?, ?)`,
            [
                followUpId,
                adminId,
                oldNote,
                newNote,
                "Follow-up note was updated.",
                followUp.quotation_reference,
                followUp.customer_name
            ]
        );

        await connection.commit();
        transactionStarted = false;

        res.status(200).json({
            status: "success",
            message: "Follow-up note updated successfully. Activity history recorded."
        });

    } catch (error) {
        if (transactionStarted) {
            await connection.rollback();
        }

        console.error("Update follow-up note error:", error);

        res.status(500).json({
            status: "error",
            message: "Unable to update follow-up note."
        });

    } finally {
        connection.release();
    }
});


// ============================================
// DELETE FOLLOW-UP
// DELETE /api/admin/follow-ups/:id
// ============================================

router.delete("/:id", verifyAdmin, async (req, res) => {
    const connection = await db.getConnection();
    let transactionStarted = false;

    try {
        const followUpId = Number(req.params.id);
        const adminId = req.admin.admin_id;

        if (!Number.isInteger(followUpId) || followUpId < 1) {
            return res.status(400).json({
                status: "error",
                message: "Invalid follow-up ID."
            });
        }

        await connection.beginTransaction();
        transactionStarted = true;

        const [followUps] = await connection.query(
            `SELECT
                f.quotation_id,
                f.follow_up_date,
                f.follow_up_note,
                f.response_status,
                q.quotation_reference,
                c.full_name AS customer_name
             FROM quotation_follow_ups f
             JOIN quotations q ON f.quotation_id = q.quotation_id
             JOIN events e ON q.event_id = e.event_id
             JOIN customers c ON e.customer_id = c.customer_id
             WHERE f.follow_up_id = ?
             FOR UPDATE`,
            [followUpId]
        );

        if (followUps.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                status: "error",
                message: "Follow-up not found."
            });
        }

        const followUp = followUps[0];

        await connection.query(
            `INSERT INTO quotation_follow_up_activity_history (
                follow_up_id,
                admin_id,
                action_type,
                old_value,
                new_value,
                activity_description,
                quotation_reference,
                customer_name
            )
            VALUES (?, ?, 'Deleted', ?, NULL, ?, ?, ?)`,
            [
                followUpId,
                adminId,
                JSON.stringify(followUp),
                `Follow-up ${followUpId} was deleted.`,
                followUp.quotation_reference,
                followUp.customer_name
            ]
        );

        await connection.query(
            `DELETE FROM quotation_follow_ups
             WHERE follow_up_id = ?`,
            [followUpId]
        );

        await connection.commit();
        transactionStarted = false;

        res.status(200).json({
            status: "success",
            message: "Follow-up deleted successfully. Activity history preserved."
        });

    } catch (error) {
        if (transactionStarted) {
            await connection.rollback();
        }

        console.error("Delete follow-up error:", error);

        res.status(500).json({
            status: "error",
            message: "Unable to delete follow-up."
        });

    } finally {
        connection.release();
    }
});

module.exports = router;
