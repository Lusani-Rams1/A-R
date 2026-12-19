const express = require("express");
const router = express.Router();

const db = require("../config/db");
const verifyAdmin = require("../middleware/verifyAdmin");

// GET /api/admin/quotations/customers
// Retrieve all customers and their quotation totals
router.get("/customers", verifyAdmin, async (req, res) => {
    try {
        const [customers] = await db.query(
            `SELECT
                c.customer_id,
                c.full_name,
                c.email,
                c.phone,
                c.created_at,
                COUNT(DISTINCT q.quotation_id) AS total_quotations

            FROM customers c

            LEFT JOIN events e
                ON c.customer_id = e.customer_id

            LEFT JOIN quotations q
                ON e.event_id = q.event_id

            GROUP BY
                c.customer_id,
                c.full_name,
                c.email,
                c.phone,
                c.created_at

            ORDER BY c.created_at DESC`
        );

        res.status(200).json({
            status: "success",
            total: customers.length,
            customers
        });

    } catch (error) {
        console.error("Admin customers error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Unable to retrieve customers."
        });
    }
});

// GET /api/admin/quotations/customers/:id
// Retrieve customer profile and quotation history
router.get("/customers/:id", verifyAdmin, async (req, res) => {

    try {

        const customerId = Number(req.params.id);

        if (!Number.isInteger(customerId) || customerId < 1) {
            return res.status(400).json({
                status: "error",
                message: "Invalid customer ID."
            });
        }

        // Retrieve customer information
        const [customers] = await db.query(
            `SELECT
                customer_id,
                full_name,
                email,
                phone,
                created_at
            FROM customers
            WHERE customer_id = ?`,
            [customerId]
        );

        if (customers.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Customer not found."
            });
        }

        // Retrieve customer's events and quotations
        const [quotations] = await db.query(
            `SELECT
                e.event_id,
                e.event_type,
                e.event_date,
                e.event_venue,
                e.event_location,
                e.guest_count,
                q.quotation_id,
                q.quotation_reference,
                q.preferred_contact,
                q.status,
                q.estimated_amount,
                q.submitted_at

            FROM events e

            LEFT JOIN quotations q
                ON e.event_id = q.event_id

            WHERE e.customer_id = ?

            ORDER BY e.created_at DESC`,
            [customerId]
        );

        res.status(200).json({
            status: "success",
            customer: customers[0],
            total_quotations: quotations.filter(
                quotation => quotation.quotation_id !== null
            ).length,
            quotations
        });

    } catch (error) {

        console.error("Customer profile error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Unable to retrieve customer profile."
        });

    }

});

// GET /api/admin/quotations/customer-stats
// Retrieve customer statistics and top customers
router.get("/customer-stats", verifyAdmin, async (req, res) => {

    try {

        // Total registered customers
        const [totalCustomers] = await db.query(
            `SELECT COUNT(*) AS total
             FROM customers`
        );

        // New customers registered this month
        const [newCustomers] = await db.query(
            `SELECT COUNT(*) AS total
             FROM customers
             WHERE created_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
             AND created_at < DATE_ADD(
                 DATE_FORMAT(CURDATE(), '%Y-%m-01'),
                 INTERVAL 1 MONTH
             )`
        );

        // Total quotations submitted
        const [totalQuotations] = await db.query(
            `SELECT COUNT(*) AS total
             FROM quotations`
        );

        // Top five customers by quotation count
        const [topCustomers] = await db.query(
            `SELECT
                c.customer_id,
                c.full_name,
                COUNT(q.quotation_id) AS total_quotations

             FROM customers c

             LEFT JOIN events e
                ON c.customer_id = e.customer_id

             LEFT JOIN quotations q
                ON e.event_id = q.event_id

             GROUP BY
                c.customer_id,
                c.full_name

             HAVING COUNT(q.quotation_id) > 0

             ORDER BY total_quotations DESC

             LIMIT 5`
        );

        res.status(200).json({
            status: "success",

            customer_stats: {
                total_customers: totalCustomers[0].total,
                new_customers_this_month: newCustomers[0].total,
                total_quotations: totalQuotations[0].total
            },

            top_customers: topCustomers
        });

    } catch (error) {

        console.error("Customer statistics error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Unable to retrieve customer statistics."
        });

    }

});

// GET /api/admin/quotations/customer-trends
// Retrieve monthly customer registration and quotation trends
router.get("/customer-trends", verifyAdmin, async (req, res) => {

    try {

        // First day of the month, five months ago
        const startDate = `
            DATE_SUB(
                DATE_FORMAT(CURDATE(), '%Y-%m-01'),
                INTERVAL 5 MONTH
            )
        `;

        // Monthly customer registrations
        const [customerRegistrations] = await db.query(
            `SELECT
                DATE_FORMAT(created_at, '%Y-%m') AS month,
                COUNT(*) AS total

             FROM customers

             WHERE created_at >= ${startDate}
             AND created_at < DATE_ADD(
                 DATE_FORMAT(CURDATE(), '%Y-%m-01'),
                 INTERVAL 1 MONTH
             )

             GROUP BY DATE_FORMAT(created_at, '%Y-%m')

             ORDER BY month ASC`
        );

        // Monthly quotation submissions
        const [quotationSubmissions] = await db.query(
            `SELECT
                DATE_FORMAT(submitted_at, '%Y-%m') AS month,
                COUNT(*) AS total

             FROM quotations

             WHERE submitted_at >= ${startDate}
             AND submitted_at < DATE_ADD(
                 DATE_FORMAT(CURDATE(), '%Y-%m-01'),
                 INTERVAL 1 MONTH
             )

             GROUP BY DATE_FORMAT(submitted_at, '%Y-%m')

             ORDER BY month ASC`
        );

        res.status(200).json({
            status: "success",
            customer_registrations: customerRegistrations,
            quotation_submissions: quotationSubmissions
        });

    } catch (error) {

        console.error("Customer trends error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Unable to retrieve customer trends."
        });

    }

});

// GET /api/admin/quotations
// Retrieve all quotations with customer, event and service details
router.get("/", verifyAdmin, async (req, res) => {
    try {
        const search = req.query.search?.trim() || "";

        const searchValue = `%${search}%`;

        const [quotations] = await db.query(
            `SELECT
                q.quotation_id,
                q.quotation_reference,
                q.status,
                q.estimated_amount,
                q.admin_notes,
                q.preferred_contact,
                q.submitted_at,
                q.updated_at,

                c.customer_id,
                c.full_name,
                c.email,
                c.phone,

                e.event_id,
                e.event_type,
                e.event_date,
                e.event_venue,
                e.event_location,
                e.guest_count,
                e.event_time,
                e.budget_range,
                e.theme,
                e.additional_requirements,

                (
                    SELECT GROUP_CONCAT(
                        s.service_name
                        ORDER BY s.service_name
                        SEPARATOR ', '
                    )
                    FROM quotation_services qs
                    JOIN services s
                        ON qs.service_id = s.service_id
                    WHERE qs.quotation_id = q.quotation_id
                ) AS selected_services

            FROM quotations q

            JOIN events e
                ON q.event_id = e.event_id

            JOIN customers c
                ON e.customer_id = c.customer_id

            WHERE
                c.full_name LIKE ?
                OR c.email LIKE ?
                OR q.quotation_reference LIKE ?

            ORDER BY q.submitted_at DESC`,
            [searchValue, searchValue, searchValue]
        );

        res.status(200).json({
            status: "success",
            total: quotations.length,
            quotations
        });

    } catch (error) {
        console.error("Admin quotations error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Unable to retrieve quotations."
        });
    }
});

// PATCH /api/admin/quotations/:id/status
// Update quotation status and record the change
router.patch("/:id/status", verifyAdmin, async (req, res) => {
    let connection;

    try {
        const quotationId = Number(req.params.id);
        const { status, changeNote } = req.body;
        console.log("STATUS UPDATE REQUEST:", req.body);
        console.log("RECEIVED ADMIN NOTE:", changeNote);

        const allowedStatuses = [
            "Pending",
            "Under Review",
            "Quoted",
            "Accepted",
            "Declined",
            "Cancelled"
        ];

        if (!Number.isInteger(quotationId) || quotationId < 1) {
            return res.status(400).json({
                status: "error",
                message: "Invalid quotation ID."
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                status: "error",
                message: "Invalid quotation status."
            });
        }

        if (
            changeNote !== undefined &&
            changeNote !== null &&
            typeof changeNote !== "string"
        ) {
            return res.status(400).json({
                status: "error",
                message: "Change note must be text."
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Lock quotation while updating
        const [quotations] = await connection.execute(
            `SELECT quotation_id, status
             FROM quotations
             WHERE quotation_id = ?
             FOR UPDATE`,
            [quotationId]
        );

        if (quotations.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                status: "error",
                message: "Quotation not found."
            });
        }

        const previousStatus = quotations[0].status;

        if (previousStatus === status) {
            await connection.rollback();

            return res.status(400).json({
                status: "error",
                message: "Quotation already has this status."
            });
        }

        // Prepare admin note
        const trimmedNote = changeNote?.trim() || null;

        // Update quotation status and admin notes
        await connection.execute(
            `UPDATE quotations
            SET status = ?,
                admin_notes = COALESCE(?, admin_notes)
            WHERE quotation_id = ?`,
            [status, trimmedNote, quotationId]
        );

        // Record status history
        await connection.execute(
            `INSERT INTO quotation_status_history
             (quotation_id, admin_id, previous_status, new_status, change_note)
             VALUES (?, ?, ?, ?, ?)`,
            [
            quotationId,
            req.admin.admin_id,
            previousStatus,
            status,
            trimmedNote
        ]
        );

        await connection.commit();

        res.status(200).json({
            status: "success",
            message: "Quotation status updated successfully.",
            quotation: {
                quotationId,
                previousStatus,
                newStatus: status
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Quotation status update error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Unable to update quotation status."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});

// GET /api/admin/quotations/:id/history
// Retrieve quotation status history
router.get("/:id/history", verifyAdmin, async (req, res) => {
    try {
        const quotationId = Number(req.params.id);

        if (!Number.isInteger(quotationId) || quotationId < 1) {
            return res.status(400).json({
                status: "error",
                message: "Invalid quotation ID."
            });
        }

        const [quotations] = await db.query(
            `SELECT quotation_id
             FROM quotations
             WHERE quotation_id = ?`,
            [quotationId]
        );

        if (quotations.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Quotation not found."
            });
        }

        const [history] = await db.query(
            `SELECT
                h.history_id,
                h.quotation_id,
                h.previous_status,
                h.new_status,
                h.change_note,
                h.changed_at,
                a.full_name AS admin_name
             FROM quotation_status_history h
             LEFT JOIN admin_users a
                ON h.admin_id = a.admin_id
             WHERE h.quotation_id = ?
             ORDER BY h.changed_at DESC, h.history_id DESC`,
            [quotationId]
        );

        res.status(200).json({
            status: "success",
            quotationId,
            total: history.length,
            history
        });

    } catch (error) {
        console.error("Quotation history error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Unable to retrieve quotation history."
        });
    }
});

// GET /api/admin/quotations/activity
// Retrieve activity history across all quotations
router.get("/activity", verifyAdmin, async (req, res) => {
    try {
        const [activities] = await db.query(
            `SELECT
                h.history_id,
                h.quotation_id,
                q.quotation_reference,
                c.full_name AS customer_name,
                h.previous_status,
                h.new_status,
                h.change_note,
                h.changed_at,
                COALESCE(a.full_name, 'Customer') AS admin_name

            FROM quotation_status_history h

            JOIN quotations q
                ON h.quotation_id = q.quotation_id

            JOIN events e
                ON q.event_id = e.event_id

            JOIN customers c
                ON e.customer_id = c.customer_id

            LEFT JOIN admin_users a
                ON h.admin_id = a.admin_id

            ORDER BY h.changed_at DESC, h.history_id DESC

            LIMIT 100`
        );

        res.status(200).json({
            status: "success",
            total: activities.length,
            activities
        });

    } catch (error) {
        console.error("Admin activity history error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Unable to retrieve activity history."
        });
    }
});

// ============================================
// QUOTATION ANALYTICS
// GET /api/admin/quotations/analytics
// ============================================

router.get("/analytics", verifyAdmin, async (req, res) => {
    try {
        // 1. Quotation status statistics
        const [statusResults] = await db.query(`
            SELECT
                COUNT(*) AS totalQuotations,

                SUM(status = 'Pending') AS pending,
                SUM(status = 'Under Review') AS underReview,
                SUM(status = 'Quoted') AS quoted,
                SUM(status = 'Accepted') AS accepted,
                SUM(status = 'Declined') AS declined,
                SUM(status = 'Cancelled') AS cancelled,

                COALESCE(SUM(estimated_amount), 0) AS estimatedValue

            FROM quotations
        `);

        const stats = statusResults[0];

        // 2. Acceptance rate
        const completedDecisions =
            Number(stats.accepted) + Number(stats.declined);

        const acceptanceRate = completedDecisions > 0
            ? (
                Number(stats.accepted) / completedDecisions
            ) * 100
            : 0;

        // 3. Monthly quotation submissions (last six months)
        const [monthlyResults] = await db.query(`
            SELECT
                DATE_FORMAT(submitted_at, '%Y-%m') AS month,
                COUNT(*) AS total
            FROM quotations
            WHERE submitted_at >= DATE_FORMAT(
                DATE_SUB(CURDATE(), INTERVAL 5 MONTH),
                '%Y-%m-01'
            )
            GROUP BY DATE_FORMAT(submitted_at, '%Y-%m')
            ORDER BY month ASC
        `);

        res.status(200).json({
            status: "success",
            analytics: {
                totalQuotations: Number(stats.totalQuotations),
                pending: Number(stats.pending || 0),
                underReview: Number(stats.underReview || 0),
                quoted: Number(stats.quoted || 0),
                accepted: Number(stats.accepted || 0),
                declined: Number(stats.declined || 0),
                cancelled: Number(stats.cancelled || 0),
                acceptanceRate: Number(acceptanceRate.toFixed(2)),
                estimatedValue: Number(stats.estimatedValue || 0)
            },
            monthlySubmissions: monthlyResults
        });

    } catch (error) {
        console.error("Quotation analytics error:", error);

        res.status(500).json({
            status: "error",
            message: "Failed to load quotation analytics."
        });
    }
});

// ============================================
// QUOTATION PERFORMANCE
// GET /api/admin/quotations/performance
// ============================================

router.get("/performance", verifyAdmin, async (req, res) => {
    try {
        const [results] = await db.query(`
            SELECT
                COUNT(q.quotation_id) AS totalQuotations,

                SUM(q.status = 'Quoted') AS awaitingResponse,

                SUM(q.status = 'Accepted') AS accepted,

                ROUND(
                    AVG(
                        CASE
                            WHEN h.first_review_at IS NOT NULL
                            THEN TIMESTAMPDIFF(
                                MINUTE,
                                q.submitted_at,
                                h.first_review_at
                            )
                        END
                    ), 0
                ) AS averageReviewMinutes,

                ROUND(
                    AVG(
                        CASE
                            WHEN h.first_quoted_at IS NOT NULL
                            THEN TIMESTAMPDIFF(
                                MINUTE,
                                q.submitted_at,
                                h.first_quoted_at
                            )
                        END
                    ), 0
                ) AS averageQuotationMinutes

            FROM quotations q

            LEFT JOIN (
                SELECT
                    quotation_id,

                    MIN(
                        CASE
                            WHEN new_status = 'Under Review'
                            THEN changed_at
                        END
                    ) AS first_review_at,

                    MIN(
                        CASE
                            WHEN new_status = 'Quoted'
                            THEN changed_at
                        END
                    ) AS first_quoted_at

                FROM quotation_status_history

                GROUP BY quotation_id

            ) h ON q.quotation_id = h.quotation_id
        `);

        const performance = results[0];

        res.status(200).json({
            status: "success",

            performance: {
                totalQuotations: Number(
                    performance.totalQuotations || 0
                ),

                awaitingResponse: Number(
                    performance.awaitingResponse || 0
                ),

                accepted: Number(
                    performance.accepted || 0
                ),

                averageReviewMinutes:
                    performance.averageReviewMinutes === null
                        ? null
                        : Number(performance.averageReviewMinutes),

                averageQuotationMinutes:
                    performance.averageQuotationMinutes === null
                        ? null
                        : Number(performance.averageQuotationMinutes)
            }
        });

    } catch (error) {
        console.error("Quotation performance error:", error);

        res.status(500).json({
            status: "error",
            message: "Unable to retrieve quotation performance."
        });
    }
});

module.exports = router;
