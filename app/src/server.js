const path = require("path");
const express = require("express");
const { Pool } = require("pg");

const app = express();
const port = Number(process.env.PORT || 3000);

const pool = new Pool({
  host: process.env.PGHOST || "db",
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || "coworking_user",
  password: process.env.PGPASSWORD || "coworking_pass",
  database: process.env.PGDATABASE || "coworking_db"
});

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

async function initDatabase() {
  const sql = `
    CREATE TABLE IF NOT EXISTS reservations (
      id SERIAL PRIMARY KEY,
      client_name VARCHAR(120) NOT NULL,
      space_name VARCHAR(80) NOT NULL,
      reservation_date DATE NOT NULL,
      start_time TIME NOT NULL,
      end_time TIME NOT NULL,
      notes TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `;

  await pool.query(sql);
}

async function runWithRetry(task, attempts = 12) {
  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await task();
      return;
    } catch (error) {
      lastError = error;
      const waitMs = Math.min(1000 * attempt, 5000);
      console.log(`Banco ainda nao disponivel. Tentativa ${attempt}/${attempts}.`);
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }

  throw lastError;
}

function validateReservation(body) {
  const requiredFields = ["client_name", "space_name", "reservation_date", "start_time", "end_time"];
  const missingFields = requiredFields.filter((field) => !String(body[field] || "").trim());

  if (missingFields.length > 0) {
    return `Preencha os campos obrigatorios: ${missingFields.join(", ")}.`;
  }

  if (body.end_time <= body.start_time) {
    return "O horario final deve ser maior que o horario inicial.";
  }

  return null;
}

app.get("/api/status", async (_req, res) => {
  try {
    const database = await pool.query("SELECT NOW() AS checked_at");
    const reservations = await pool.query("SELECT COUNT(*)::int AS total FROM reservations");

    res.json({
      app: "online",
      database: "connected",
      checked_at: database.rows[0].checked_at,
      total_reservations: reservations.rows[0].total
    });
  } catch (error) {
    res.status(500).json({
      app: "online",
      database: "error",
      message: error.message
    });
  }
});

app.get("/api/reservations", async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        client_name,
        space_name,
        TO_CHAR(reservation_date, 'YYYY-MM-DD') AS reservation_date,
        TO_CHAR(start_time, 'HH24:MI') AS start_time,
        TO_CHAR(end_time, 'HH24:MI') AS end_time,
        COALESCE(notes, '') AS notes,
        TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at
      FROM reservations
      ORDER BY reservation_date ASC, start_time ASC, id DESC;
    `);

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post("/api/reservations", async (req, res) => {
  const validationError = validateReservation(req.body);

  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  try {
    const result = await pool.query(
      `
        INSERT INTO reservations
          (client_name, space_name, reservation_date, start_time, end_time, notes)
        VALUES
          ($1, $2, $3, $4, $5, $6)
        RETURNING id;
      `,
      [
        req.body.client_name.trim(),
        req.body.space_name.trim(),
        req.body.reservation_date,
        req.body.start_time,
        req.body.end_time,
        String(req.body.notes || "").trim()
      ]
    );

    res.status(201).json({
      id: result.rows[0].id,
      message: "Reserva cadastrada com sucesso."
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.delete("/api/reservations/:id", async (req, res) => {
  try {
    const result = await pool.query("DELETE FROM reservations WHERE id = $1 RETURNING id", [req.params.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Reserva nao encontrada." });
    }

    res.json({ message: "Reserva removida." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

runWithRetry(initDatabase)
  .then(() => {
    app.listen(port, () => {
      console.log(`Sistema de coworking rodando na porta ${port}.`);
    });
  })
  .catch((error) => {
    console.error("Nao foi possivel iniciar a aplicacao:", error);
    process.exit(1);
  });
