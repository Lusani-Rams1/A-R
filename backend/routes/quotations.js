const express = require("express");
const crypto = require("crypto");
const router = express.Router();

const db = require("../config/db");

// POST: Submit a quotation request
router.post("/", async (req, res) => {
    const {
        eventType,
        eventDate,
        eventVenue,
        eventLocation,
        guestCount,
        eventTime,
        services,
        budget,
        theme,
        requirements,
        fullName,
        email,
        phone,
        preferredContact
    } = req.body;

    // Validate required fields
    if (
        !eventType || !eventDate || !eventLocation ||
        !guestCount || !fullName || !email || !phone
    ) {
        return res.status(400).json({
            status: "error",
            message: "Please complete all required fields."
        });
    }


    // Validate event date
    const today = new Date();

    const localToday = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    // Check date format
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (!datePattern.test(eventDate)) {
        return res.status(400).json({
            status: "error",
            message: "Please provide a valid event date."
        });
    }

    // Check that the date actually exists
    const [year, month, day] = eventDate.split("-").map(Number);

    const parsedDate = new Date(Date.UTC(year, month - 1, day));

    const isValidDate =
        parsedDate.getUTCFullYear() === year &&
        parsedDate.getUTCMonth() === month - 1 &&
        parsedDate.getUTCDate() === day;

    if (!isValidDate || eventDate < localToday) {
        return res.status(400).json({
            status: "error",
            message: "Please provide a valid event date that is not in the past."
        });
    }


    if (!Number.isInteger(Number(guestCount)) || Number(guestCount) < 1) {
        return res.status(400).json({
            status: "error",
            message: "Guest count must be at least 1."
        });
    }

    if (!Array.isArray(services) || services.length === 0) {
        return res.status(400).json({
            status: "error",
            message: "Please select at least one service."
        });
    }

    const selectedServices = [...new Set(services)];

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        // Find selected services in the database
        const placeholders = selectedServices.map(() => "?").join(",");

        const [serviceRows] = await connection.query(
            `SELECT service_id, service_name
             FROM services
             WHERE service_name IN (${placeholders})
             AND is_active = TRUE`,
            selectedServices
        );

        if (serviceRows.length !== selectedServices.length) {
            await connection.rollback();

            return res.status(400).json({
                status: "error",
                message: "One or more selected services are invalid."
            });
        }

        // Save customer
        const [customerResult] = await connection.query(
            `INSERT INTO customers (full_name, email, phone)
             VALUES (?, ?, ?)`,
            [
                fullName.trim(),
                email.trim().toLowerCase(),
                phone.trim()
            ]
        );

        // Save event
        const [eventResult] = await connection.query(
            `INSERT INTO events (
                customer_id,
                event_type,
                event_date,
                event_venue,
                event_location,
                guest_count,
                event_time,
                budget_range,
                theme,
                additional_requirements
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                customerResult.insertId,
                eventType,
                eventDate,
                eventVenue || null,
                eventLocation.trim(),
                Number(guestCount),
                eventTime || null,
                budget || null,
                theme || null,
                requirements || null
            ]
        );

        // Generate a unique quotation reference
        const quotationReference =
            `ARQ-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

        // Save quotation
        const [quotationResult] = await connection.query(
            `INSERT INTO quotations (
                event_id,
                quotation_reference,
                preferred_contact
            ) VALUES (?, ?, ?)`,
            [
                eventResult.insertId,
                quotationReference,
                preferredContact || "WhatsApp"
            ]
        );

        // Save selected services
        for (const service of serviceRows) {
            await connection.query(
                `INSERT INTO quotation_services
                (quotation_id, service_id)
                VALUES (?, ?)`,
                [quotationResult.insertId, service.service_id]
            );
        }

        // Record initial quotation status
        await connection.query(
            `INSERT INTO quotation_status_history (
                quotation_id,
                previous_status,
                new_status,
                change_note
            ) VALUES (?, ?, ?, ?)`,
            [
                quotationResult.insertId,
                null,
                "Pending",
                "Quotation request submitted."
            ]
        );

        await connection.commit();

        res.status(201).json({
            status: "success",
            message: "Your quotation request has been submitted successfully!",
            quotationReference
        });

    } catch (error) {
        await connection.rollback();

        console.error("Quotation submission error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Unable to submit your quotation request. Please try again."
        });

    } finally {
        connection.release();
    }
});

module.exports = router;
