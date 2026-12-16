require("dotenv").config();

const bcrypt = require("bcrypt");
const readline = require("readline");
const db = require("./config/db");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function ask(question) {
    return new Promise(resolve => {
        rl.question(question, resolve);
    });
}

// Hide password while typing
function askPassword(question) {
    return new Promise(resolve => {
        const stdin = process.stdin;

        process.stdout.write(question);

        let password = "";

        stdin.setRawMode(true);
        stdin.resume();
        stdin.setEncoding("utf8");

        function onData(char) {
            if (char === "\u0003") {
                process.stdout.write("\nCancelled.\n");
                process.exit(1);
            }

            if (char === "\r" || char === "\n") {
                stdin.removeListener("data", onData);
                stdin.setRawMode(false);
                process.stdout.write("\n");
                resolve(password);
                return;
            }

            if (char === "\u007f" || char === "\b") {
                password = password.slice(0, -1);
                return;
            }

            if (char >= " ") {
                password += char;
            }
        }

        stdin.on("data", onData);
    });
}

async function createAdmin() {

    try {

        console.log("\n===== A&R EVENTS ADMIN SETUP =====\n");

        const fullName = (await ask("Administrator full name: ")).trim();

        const email = (await ask("Administrator email: "))
            .trim()
            .toLowerCase();

        const password = await askPassword("Create password: ");

        if (!fullName || !email || !password) {
            throw new Error("All fields are required.");
        }

        if (password.length < 12) {
            throw new Error("Password must contain at least 12 characters.");
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            throw new Error("Please enter a valid email address.");
        }

        const [existingAdmin] = await db.query(
            "SELECT admin_id FROM admin_users WHERE email = ?",
            [email]
        );

        if (existingAdmin.length > 0) {
            throw new Error("An administrator with this email already exists.");
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Save administrator
        await db.query(
            `INSERT INTO admin_users
            (full_name, email, password_hash, role, is_active)
            VALUES (?, ?, ?, 'Admin', TRUE)`,
            [fullName, email, passwordHash]
        );

        console.log("\nAdministrator account created successfully!");
        console.log("Name:", fullName);
        console.log("Email:", email);
        console.log("Role: Admin");
        console.log("Status: Active");

    } catch (error) {

        console.error("\nAdmin setup error:", error.message);

    } finally {

        rl.close();
        await db.end();

    }
}

if (!process.stdin.isTTY) {
    console.error("Please run this script directly in a terminal.");
    process.exit(1);
}

createAdmin();
