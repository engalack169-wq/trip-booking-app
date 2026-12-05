# Wayfarer Trip Booking

A mobile-first trip discovery and booking app. The frontend is plain HTML, CSS, and JavaScript; the REST API is Node.js/Express with MySQL persistence.

## Requirements

- Node.js 18 or newer
- MySQL 8.0 or newer
- npm

## Setup

1. Create the database and sample trips:

   ```sh
   mysql -u root -p < database/schema.sql
   ```

2. Install Node dependencies:

   ```sh
   npm install
   ```

3. Configure the database. The defaults are `localhost:3306`, user `root`, an empty password, and database `wayfarer`. Override them with environment variables as needed:

   ```text
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=wayfarer
   PORT=3000
   ```

   Set these in your shell or your preferred environment configuration; do not commit credentials.

4. Start the server:

   ```sh
   npm start
   ```

5. Open [http://localhost:3000](http://localhost:3000).

## API

- `GET /api/trips` — list upcoming trips.
- `GET /api/trips/:id` — return one trip, or `404` if it does not exist.
- `POST /api/bookings` — create a booking. Send JSON such as:

  ```json
  {
    "tripId": 1,
    "fullName": "Alex Morgan",
    "email": "alex@example.com",
    "seats": 2
  }
  ```

  Success returns `201`; invalid input returns `400`; unknown trips return `404`; insufficient availability returns `409`. Booking creation and seat deduction run in one transaction while locking the trip row, preventing overbooking during concurrent requests.

All API responses are JSON. MySQL values are passed through prepared statements rather than interpolated into SQL.

## Database

`database/schema.sql` creates the `wayfarer` database, the InnoDB `trips` and `bookings` tables, constraints and indexes, and six sample trips. Destinations are unique per country, so re-running the script updates the matching sample rows rather than duplicating them.

## Frontend behavior

Trip cards are loaded from the API with `fetch`; destination search filters the loaded trips without navigating or reloading. The booking form validates required fields and email format, reports validation, server, seat-conflict, and network errors accessibly, and refreshes trip availability after a successful booking.
