const express = require("express");
const router = express.Router();

const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const db = require("../config/db");

// ADMIN LOGIN
// POST /api/admin/auth/login
router.post("/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {

            return res.status(400).json({
                status: "error",
                message: "Email and password are required."
            });

        }

        if (!process.env.JWT_SECRET) {

            console.error("JWT_SECRET is missing.");

            return res.status(500).json({
                status: "error",
                message: "Authentication service is not configured."
            });

        }

        // Find administrator
        const [admins] = await db.query(
            `SELECT
                admin_id,
                full_name,
                email,
                password_hash,
                role,
                is_active
             FROM admin_users
             WHERE email = ?
             LIMIT 1`,
            [email.trim().toLowerCase()]
        );

        if (admins.length === 0) {

            return res.status(401).json({
                status: "error",
                message: "Invalid email or password."
            });

        }

        const admin = admins[0];

        // Check account status
        if (!admin.is_active) {

            return res.status(403).json({
                status: "error",
                message: "Your administrator account is inactive."
            });

        }

        // Verify password
        const passwordMatch = await bcrypt.compare(
            password,
            admin.password_hash
        );

        if (!passwordMatch) {

            return res.status(401).json({
                status: "error",
                message: "Invalid email or password."
            });

        }

        // Generate JWT
        const token = jwt.sign(
            {
                adminId: admin.admin_id,
                role: admin.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "8h"
            }
        );

        // Successful login
        return res.status(200).json({

            status: "success",

            message: "Administrator login successful.",

            token,

            admin: {
                adminId: admin.admin_id,
                fullName: admin.full_name,
                email: admin.email,
                role: admin.role
            }

        });

    } catch (error) {

        console.error("Admin login error:", error.message);

        return res.status(500).json({
            status: "error",
            message: "Unable to process administrator login."
        });

    }

});

module.exports = router;
