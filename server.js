const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");

const app = express();
const port = Number(process.env.PORT) || 3000;
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "wayfarer",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/trips", async (req, res, next) => {
  try {
    const [trips] = await pool.execute(
      `SELECT id, destination, country, summary, start_date AS startDate,
              end_date AS endDate, price, available_seats AS availableSeats, image_url AS imageUrl
       FROM trips
       WHERE start_date >= CURRENT_DATE()
       ORDER BY start_date, id`
    );
    res.json({ trips });
  } catch (error) {
    next(error);
  }
});

app.get("/api/trips/:id", async (req, res, next) => {
  const tripId = Number(req.params.id);
  if (!Number.isSafeInteger(tripId) || tripId < 1) {
    return res.status(400).json({ message: "Trip ID must be a positive integer." });
  }

  try {
    const [trips] = await pool.execute(
      `SELECT id, destination, country, summary, start_date AS startDate,
              end_date AS endDate, price, available_seats AS availableSeats, image_url AS imageUrl
       FROM trips WHERE id = ?`,
      [tripId]
    );
    if (trips.length === 0) {
      return res.status(404).json({ message: "Trip not found." });
    }
    return res.json({ trip: trips[0] });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/bookings", async (req, res, next) => {
  const { tripId, fullName, email, seats } = req.body || {};
  const parsedTripId = Number(tripId);
  const parsedSeats = Number(seats);
  const name = typeof fullName === "string" ? fullName.trim() : "";
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);

  if (
    !Number.isSafeInteger(parsedTripId) || parsedTripId < 1 ||
    !name || name.length > 100 ||
    !emailIsValid || normalizedEmail.length > 254 ||
    !Number.isSafeInteger(parsedSeats) || parsedSeats < 1 || parsedSeats > 8
  ) {
    return res.status(400).json({
      message: "Enter a valid trip, name, email address, and a seat count from 1 to 8."
    });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [trips] = await connection.execute(
      "SELECT id, destination, available_seats FROM trips WHERE id = ? FOR UPDATE",
      [parsedTripId]
    );

    if (trips.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: "That trip is no longer available." });
    }
    if (trips[0].available_seats < parsedSeats) {
      await connection.rollback();
      return res.status(409).json({
        message: `Only ${trips[0].available_seats} seat${trips[0].available_seats === 1 ? "" : "s"} remain. Please choose fewer seats.`
      });
    }

    const [bookingResult] = await connection.execute(
      "INSERT INTO bookings (trip_id, full_name, email, seats) VALUES (?, ?, ?, ?)",
      [parsedTripId, name, normalizedEmail, parsedSeats]
    );
    await connection.execute(
      "UPDATE trips SET available_seats = available_seats - ? WHERE id = ?",
      [parsedSeats, parsedTripId]
    );
    await connection.commit();

    return res.status(201).json({
      message: `You're booked for ${trips[0].destination}!`,
      booking: {
        id: bookingResult.insertId,
        tripId: parsedTripId,
        fullName: name,
        email: normalizedEmail,
        seats: parsedSeats
      }
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    return next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ message: "Request body must be valid JSON." });
  }
  console.error("Request failed:", error.message);
  return res.status(500).json({ message: "The service is temporarily unavailable. Please try again." });
});

app.listen(port, () => {
  console.log(`Wayfarer is running at http://localhost:${port}`);
});
