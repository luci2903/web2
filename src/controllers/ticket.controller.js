const { initDB } = require('../config/db');

// Validar que el usuario pertenece al proyecto
const checkProjectAccess = async (db, projectId, userId) => {
    const project = await db.get(`
        SELECT p.* FROM projects p
        LEFT JOIN project_members pm ON p.id = pm.projectId
        WHERE p.id = ? AND (p.ownerId = ? OR pm.userId = ?)
    `, [projectId, userId, userId]);
    return !!project;
};

const getTickets = async (req, res) => {
    const { projectId } = req.params;
    try {
        const db = await initDB();
        
        if (!(await checkProjectAccess(db, projectId, req.user.userId))) {
            return res.status(403).json({ error: 'No tienes acceso a este proyecto' });
        }

        const tickets = await db.all(`
            SELECT t.*, u.name as assigneeName 
            FROM tickets t
            JOIN users u ON t.assigneeId = u.id
            WHERE t.projectId = ?
        `, [projectId]);

        res.json(tickets);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error interno' });
    }
};

const createTicket = async (req, res) => {
    const { projectId } = req.params;
    const { title, description, assigneeId } = req.body;
    try {
        const db = await initDB();
        
        if (!(await checkProjectAccess(db, projectId, req.user.userId))) {
            return res.status(403).json({ error: 'No tienes acceso a este proyecto' });
        }

        // Validar que el asignado pertenezca al proyecto
        const assigneeHasAccess = await checkProjectAccess(db, projectId, assigneeId);
        if (!assigneeHasAccess) {
            return res.status(400).json({ error: 'El usuario asignado no pertenece al proyecto' });
        }

        const result = await db.run(
            'INSERT INTO tickets (title, description, status, projectId, assigneeId) VALUES (?, ?, ?, ?, ?)',
            [title, description || '', 'Pendiente', projectId, assigneeId]
        );

        res.status(201).json({
            id: result.lastID,
            title,
            description,
            status: 'Pendiente',
            projectId,
            assigneeId
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error interno' });
    }
};

const updateTicket = async (req, res) => {
    const { projectId, id } = req.params;
    const { title, description, status, assigneeId } = req.body;
    try {
        const db = await initDB();
        
        if (!(await checkProjectAccess(db, projectId, req.user.userId))) {
            return res.status(403).json({ error: 'No tienes acceso a este proyecto' });
        }

        const ticket = await db.get('SELECT * FROM tickets WHERE id = ? AND projectId = ?', [id, projectId]);
        if (!ticket) return res.status(404).json({ error: 'Ticket no encontrado' });

        // Regla de negocio: "Un ticket debe tener un estado válido. Solo se puede mover de Pendiente a En Progreso y de En Progreso a Completado."
        const validTransitions = {
            'Pendiente': ['En Progreso'],
            'En Progreso': ['Pendiente', 'Completado'],
            'Completado': ['En Progreso']
        };

        if (status && status !== ticket.status) {
            if (!validTransitions[ticket.status] || !validTransitions[ticket.status].includes(status)) {
                return res.status(400).json({ error: `Transición de estado inválida de ${ticket.status} a ${status}` });
            }
        }

        if (assigneeId) {
            const assigneeHasAccess = await checkProjectAccess(db, projectId, assigneeId);
            if (!assigneeHasAccess) {
                return res.status(400).json({ error: 'El usuario asignado no pertenece al proyecto' });
            }
        }

        const newTitle = title || ticket.title;
        const newDesc = description !== undefined ? description : ticket.description;
        const newStatus = status || ticket.status;
        const newAssignee = assigneeId || ticket.assigneeId;

        await db.run(
            'UPDATE tickets SET title = ?, description = ?, status = ?, assigneeId = ? WHERE id = ?',
            [newTitle, newDesc, newStatus, newAssignee, id]
        );

        res.json({ id: parseInt(id), title: newTitle, description: newDesc, status: newStatus, assigneeId: newAssignee, projectId: parseInt(projectId) });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error interno' });
    }
};

module.exports = { getTickets, createTicket, updateTicket };
