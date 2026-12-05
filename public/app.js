const tripList = document.querySelector("#trip-list");
const tripCount = document.querySelector("#trip-count");
const destinationSearch = document.querySelector("#destination-search");
const tripSelect = document.querySelector("#trip-select");
const bookingForm = document.querySelector("#booking-form");
const statusMessage = document.querySelector("#form-status");
const submitButton = bookingForm.querySelector('button[type="submit"]');

let trips = [];

const palettes = [
  ["#c9d4b8", "#849473", "#52654f"],
  ["#d9c4a4", "#bc8c65", "#795847"],
  ["#b7c9c1", "#78918b", "#435e5b"],
  ["#d8c49c", "#b08a5d", "#6f6148"],
  ["#c4c7b1", "#8b9674", "#59634e"],
  ["#d0c0b2", "#a47d6d", "#68554a"]
];
const tripSymbols = ["✦", "◒", "⌁", "✳", "⌂", "☼"];

function formatDate(dateString) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(`${dateString}T12:00:00`));
}

function renderTrips() {
  const query = destinationSearch.value.trim().toLocaleLowerCase();
  const filteredTrips = trips.filter((trip) =>
    `${trip.destination} ${trip.country}`.toLocaleLowerCase().includes(query)
  );
  tripCount.textContent = `${filteredTrips.length} ${filteredTrips.length === 1 ? "trip" : "trips"}`;

  if (filteredTrips.length === 0) {
    tripList.innerHTML = '<p class="empty-message">No trips match that destination. Try another place.</p>';
    return;
  }

  tripList.innerHTML = filteredTrips.map((trip) => {
    const [sky, accent, shadow] = palettes[(trip.id - 1) % palettes.length];
    const available = Number(trip.availableSeats);
    return `
      <article class="trip-card">
        <div class="trip-image" style="--trip-sky:${sky};--trip-accent:${accent};--trip-shadow:${shadow};background:linear-gradient(160deg,${sky},#e7d8bd)" role="img" aria-label="Illustrated landscape for ${escapeHtml(trip.destination)}">
          <span>${available > 0 ? `${available} PLACES LEFT` : "SOLD OUT"}</span>
          <b class="trip-icon" aria-hidden="true">${tripSymbols[(trip.id - 1) % tripSymbols.length]}</b>
        </div>
        <div class="trip-content">
          <p class="trip-location">${escapeHtml(trip.country)} · ${formatDate(trip.startDate)} – ${formatDate(trip.endDate)}</p>
          <h3>${escapeHtml(trip.destination)}</h3>
          <p class="trip-summary">${escapeHtml(trip.summary)}</p>
          <div class="trip-meta">
            <span>FROM <strong>$${Number(trip.price).toLocaleString("en-US")}</strong> / PERSON</span>
            <button type="button" data-trip-id="${trip.id}" ${available === 0 ? "disabled" : ""}>${available === 0 ? "Fully booked" : "Choose trip ↗"}</button>
          </div>
        </div>
      </article>`;
  }).join("");

  tripList.querySelectorAll("[data-trip-id]").forEach((button) => {
    button.addEventListener("click", () => {
      tripSelect.value = button.dataset.tripId;
      updateSeatOptions();
      document.querySelector("#booking").scrollIntoView({ behavior: "smooth" });
      tripSelect.focus({ preventScroll: true });
    });
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function updateSeatOptions() {
  const selectedTrip = trips.find((trip) => String(trip.id) === tripSelect.value);
  const maxSeats = Math.min(8, selectedTrip ? Number(selectedTrip.availableSeats) : 8);
  const currentSeats = Number(bookingForm.elements.seats.value);
  Array.from(bookingForm.elements.seats.options).forEach((option) => {
    const isAvailable = Number(option.value) <= maxSeats;
    option.disabled = !isAvailable;
    option.hidden = !isAvailable;
  });
  if (selectedTrip && maxSeats > 0 && currentSeats > maxSeats) {
    bookingForm.elements.seats.value = String(maxSeats);
  }
}

function setFieldError(field, errorElement, message) {
  field.setAttribute("aria-invalid", message ? "true" : "false");
  errorElement.textContent = message;
}

function validateForm() {
  const tripError = document.querySelector("#trip-error");
  const nameError = document.querySelector("#name-error");
  const emailError = document.querySelector("#email-error");
  const tripId = tripSelect.value;
  const fullName = bookingForm.elements.fullName.value.trim();
  const email = bookingForm.elements.email.value.trim();
  const selectedTrip = trips.find((trip) => String(trip.id) === tripId);

  setFieldError(tripSelect, tripError, !tripId ? "Choose a trip to continue." : "");
  setFieldError(bookingForm.elements.fullName, nameError, !fullName ? "Enter your name." : fullName.length > 100 ? "Use 100 characters or fewer." : "");
  setFieldError(bookingForm.elements.email, emailError, !bookingForm.elements.email.validity.valid || !email ? "Enter a valid email address." : "");

  if (tripId && !selectedTrip) {
    setFieldError(tripSelect, tripError, "Choose an available trip.");
  } else if (selectedTrip && Number(selectedTrip.availableSeats) < 1) {
    setFieldError(tripSelect, tripError, "This trip is fully booked. Choose another.");
  }
  return bookingForm.querySelector('[aria-invalid="true"]') === null;
}

async function loadTrips() {
  try {
    const response = await fetch("/api/trips");
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Trips could not be loaded.");
    }
    trips = data.trips;
    tripSelect.innerHTML = '<option value="">Select a destination</option>' + trips.map((trip) =>
      `<option value="${trip.id}" ${Number(trip.availableSeats) === 0 ? "disabled" : ""}>${escapeHtml(trip.destination)} — ${escapeHtml(trip.country)}${Number(trip.availableSeats) === 0 ? " (fully booked)" : ""}</option>`
    ).join("");
    tripList.setAttribute("aria-busy", "false");
    renderTrips();
  } catch (error) {
    tripList.setAttribute("aria-busy", "false");
    tripList.innerHTML = '<p class="empty-message">We couldn’t load trips right now. Please refresh to try again.</p>';
    tripCount.textContent = "Trips unavailable";
    showStatus(error instanceof TypeError ? "We couldn’t connect to the trip service. Check your connection and try again." : error.message, "error");
  }
}

function showStatus(message, type) {
  statusMessage.textContent = message;
  statusMessage.dataset.type = type;
}

destinationSearch.addEventListener("input", renderTrips);
tripSelect.addEventListener("change", updateSeatOptions);

bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showStatus("", "");
  if (!validateForm()) {
    showStatus("Please check the highlighted fields and try again.", "error");
    bookingForm.querySelector('[aria-invalid="true"]').focus();
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Sending your request…";
  const booking = {
    tripId: Number(tripSelect.value),
    fullName: bookingForm.elements.fullName.value.trim(),
    email: bookingForm.elements.email.value.trim(),
    seats: Number(bookingForm.elements.seats.value)
  };

  try {
    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(booking)
    });
    const data = await response.json();
    if (response.status === 409) {
      showStatus(data.message || "There aren’t enough seats left. Please choose fewer seats.", "error");
      await loadTrips();
      updateSeatOptions();
      return;
    }
    if (response.status === 400) {
      showStatus(data.message || "Some booking details are invalid. Please check the form.", "error");
      return;
    }
    if (!response.ok) {
      showStatus(data.message || "We couldn’t complete that booking. Please try again.", "error");
      return;
    }

    showStatus(data.message || "Your booking is confirmed. We’ll be in touch soon.", "success");
    bookingForm.reset();
    await loadTrips();
    updateSeatOptions();
  } catch (error) {
    showStatus("We couldn’t connect to the booking service. Check your connection and try again.", "error");
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = 'Request a booking <span aria-hidden="true">↗</span>';
  }
});

loadTrips();
