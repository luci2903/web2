const express = require("express");
const cors = require("cors");
const { initDB } = require("./config/db");

const authRoutes = require("./routes/auth.routes");
const projectRoutes = require("./routes/project.routes");
const ticketRoutes = require("./routes/ticket.routes");

const app = express();

app.use(cors());
app.use(express.json());

// Init Database
initDB().then(() => {
    console.log("Base de datos SQLite inicializada.");
}).catch(err => {
    console.error("Error al inicializar la BD:", err);
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/projects/:projectId/tickets", ticketRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Algo salió mal!' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Backend corriendo en http://localhost:${PORT}`);
});
