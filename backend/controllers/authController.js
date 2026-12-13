import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import db from "../config/db.js";
import {
  clearSessionCookie,
  getSessionToken,
  hashSessionToken,
  setSessionCookie,
} from "../middleware/authMiddleware.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_ROUNDS = 12;

function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function validEmail(email) {
  return email.length <= 254 && EMAIL_PATTERN.test(email);
}

function newSessionToken() {
  return randomBytes(32).toString("base64url");
}

export async function register(req, res, next) {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const fullName =
    typeof body.fullName === "string" ? body.fullName.trim() : "";
  const email = normalizeEmail(body.email);
  const password = body.password;

  if (
    !fullName ||
    fullName.length > 120 ||
    !email ||
    typeof password !== "string"
  ) {
    return res.status(400).json({
      message: "Full name, email, and password are required.",
    });
  }

  if (!validEmail(email)) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }

  if (password.length < 10 || password.length > 128) {
    return res.status(400).json({
      message: "Password must be between 10 and 128 characters.",
    });
  }

  if (password !== body.confirmPassword) {
    return res.status(400).json({ message: "Passwords do not match." });
  }

  try {
    const [existingUsers] = await db.execute(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [email],
    );

    if (existingUsers.length) {
      return res.status(409).json({
        message: "An account with this email address already exists.",
      });
    }

    await db.execute(
      `INSERT INTO users (full_name, email, password_hash)
       VALUES (?, ?, ?)`,
      [fullName, email, await bcrypt.hash(password, BCRYPT_ROUNDS)],
    );

    return res.status(201).json({
      message: "Account created successfully.",
      email,
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "An account with this email address already exists.",
      });
    }
    return next(error);
  }
}

export async function login(req, res, next) {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const email = normalizeEmail(body.email);
  const password = body.password;

  if (
    !validEmail(email) ||
    typeof password !== "string" ||
    !password ||
    password.length > 128
  ) {
    return res.status(400).json({ message: "Enter a valid email and password." });
  }

  try {
    const [users] = await db.execute(
      `SELECT id, full_name, email, password_hash
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [email],
    );

    if (!users.length || !(await bcrypt.compare(password, users[0].password_hash))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const user = users[0];
    const token = newSessionToken();
    const tokenHash = hashSessionToken(token);
    const currentToken = getSessionToken(req);

    if (currentToken) {
      await db.execute(
        "DELETE FROM user_sessions WHERE session_token_hash = ?",
        [hashSessionToken(currentToken)],
      );
    }

    await db.execute(
      `INSERT INTO user_sessions (user_id, session_token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 DAY))`,
      [user.id, tokenHash],
    );
    await db.execute(
      "DELETE FROM user_sessions WHERE expires_at <= UTC_TIMESTAMP()",
    );

    setSessionCookie(res, token);
    return res.json({
      user: { id: user.id, fullName: user.full_name, email: user.email },
    });
  } catch (error) {
    return next(error);
  }
}

export async function logout(req, res, next) {
  const token = getSessionToken(req);

  try {
    if (token) {
      await db.execute(
        "DELETE FROM user_sessions WHERE session_token_hash = ?",
        [hashSessionToken(token)],
      );
    }
    clearSessionCookie(res);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}

export function getCurrentUser(req, res) {
  const { id, full_name, email } = req.user;
  return res.json({
    user: { id, fullName: full_name, email },
  });
}
