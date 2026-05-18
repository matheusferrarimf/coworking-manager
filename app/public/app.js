const form = document.querySelector("#reservationForm");
const feedback = document.querySelector("#formFeedback");
const table = document.querySelector("#reservationsTable");
const refreshButton = document.querySelector("#refreshButton");
const statusBadge = document.querySelector("#statusBadge");

function setFeedback(message, type = "") {
  feedback.textContent = message;
  feedback.className = `feedback ${type}`.trim();
}

function formatDate(value) {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderRows(reservations) {
  if (reservations.length === 0) {
    table.innerHTML = `
      <tr>
        <td class="empty" colspan="5">Nenhuma reserva cadastrada.</td>
      </tr>
    `;
    return;
  }

  table.innerHTML = reservations
    .map(
      (reservation) => `
        <tr>
          <td>
            <strong>${escapeHtml(reservation.client_name)}</strong>
            <br />
            <small>${escapeHtml(reservation.notes || "Sem observacoes")}</small>
          </td>
          <td>${escapeHtml(reservation.space_name)}</td>
          <td>${formatDate(reservation.reservation_date)}</td>
          <td>${escapeHtml(reservation.start_time)} - ${escapeHtml(reservation.end_time)}</td>
          <td>
            <button class="danger" data-id="${reservation.id}" type="button">Remover</button>
          </td>
        </tr>
      `
    )
    .join("");
}

async function updateStatus() {
  try {
    const response = await fetch("/api/status");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Erro ao consultar status.");
    }

    statusBadge.className = "status connected";
    statusBadge.innerHTML = `
      <span class="status-dot"></span>
      <span>Banco conectado - ${data.total_reservations} reservas</span>
    `;
  } catch (error) {
    statusBadge.className = "status error";
    statusBadge.innerHTML = `
      <span class="status-dot"></span>
      <span>Banco sem conexao</span>
    `;
  }
}

async function loadReservations() {
  try {
    const response = await fetch("/api/reservations");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Erro ao carregar reservas.");
    }

    renderRows(data);
    await updateStatus();
  } catch (error) {
    table.innerHTML = `
      <tr>
        <td class="empty" colspan="5">${error.message}</td>
      </tr>
    `;
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  setFeedback("Salvando...");

  const formData = new FormData(form);
  const body = Object.fromEntries(formData.entries());

  try {
    const response = await fetch("/api/reservations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Nao foi possivel cadastrar.");
    }

    form.reset();
    setFeedback(data.message, "success");
    await loadReservations();
  } catch (error) {
    setFeedback(error.message, "error");
  }
});

table.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-id]");

  if (!button) {
    return;
  }

  try {
    const response = await fetch(`/api/reservations/${button.dataset.id}`, {
      method: "DELETE"
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Nao foi possivel remover.");
    }

    setFeedback(data.message, "success");
    await loadReservations();
  } catch (error) {
    setFeedback(error.message, "error");
  }
});

refreshButton.addEventListener("click", loadReservations);

loadReservations();
