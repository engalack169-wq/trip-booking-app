CREATE DATABASE IF NOT EXISTS wayfarer
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE wayfarer;

CREATE TABLE IF NOT EXISTS trips (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  destination VARCHAR(120) NOT NULL,
  country VARCHAR(120) NOT NULL,
  summary VARCHAR(500) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  available_seats SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  image_url VARCHAR(500) DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_trips_destination_country (destination, country),
  CONSTRAINT chk_trip_dates CHECK (end_date > start_date),
  CONSTRAINT chk_trip_price CHECK (price >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  trip_id INT UNSIGNED NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL,
  seats TINYINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_bookings_trip (trip_id),
  CONSTRAINT fk_bookings_trip FOREIGN KEY (trip_id) REFERENCES trips(id),
  CONSTRAINT chk_booking_seats CHECK (seats BETWEEN 1 AND 8)
) ENGINE=InnoDB;

INSERT INTO trips
  (destination, country, summary, start_date, end_date, price, available_seats, image_url)
VALUES
  ('Dolomites', 'Italy', 'Alpine mornings, quiet trails, and long lunches in mountain refuges.', '2027-06-12', '2027-06-18', 1290.00, 8, NULL),
  ('Marrakech', 'Morocco', 'A sensory city stay with a mountain day trip and a little room to wander.', '2027-07-04', '2027-07-09', 980.00, 6, NULL),
  ('Azores', 'Portugal', 'Volcanic lakes, green coastlines, and restorative swims in the Atlantic.', '2027-08-16', '2027-08-22', 1450.00, 10, NULL),
  ('Oaxaca', 'Mexico', 'Market mornings, mezcal country, and the colorful heart of southern Mexico.', '2027-09-10', '2027-09-17', 1680.00, 7, NULL),
  ('Lofoten Islands', 'Norway', 'Sea air, fishing villages, and dramatic Arctic light along the coast.', '2027-10-02', '2027-10-08', 1890.00, 5, NULL),
  ('Kyoto', 'Japan', 'A slower side of Japan: quiet lanes, temple gardens, and seasonal kitchens.', '2027-11-14', '2027-11-21', 2140.00, 8, NULL)
ON DUPLICATE KEY UPDATE destination = VALUES(destination);
