const jwt = require("jsonwebtoken");
const db = require("../config/db");

const verifyAdmin = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                status: "error",
                message: "Access denied. Please log in."
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const [admins] = await db.query(
            `SELECT admin_id, full_name, email, role, is_active
             FROM admin_users
             WHERE admin_id = ?
             LIMIT 1`,
            [decoded.adminId]
        );

        if (admins.length === 0 || !admins[0].is_active) {
            return res.status(403).json({
                status: "error",
                message: "Administrator account is inactive or unavailable."
            });
        }

        if (admins[0].role !== "Admin") {
            return res.status(403).json({
                status: "error",
                message: "Administrator access required."
            });
        }

        req.admin = admins[0];

        next();

    } catch (error) {
        return res.status(401).json({
            status: "error",
            message: "Invalid or expired login session."
        });
    }
};

module.exports = verifyAdmin;
