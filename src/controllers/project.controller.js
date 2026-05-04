const { initDB } = require('../config/db');

const getProjects = async (req, res) => {
    try {
        const db = await initDB();
        // Obtener proyectos donde el usuario es dueño o miembro
        const projects = await db.all(`
            SELECT DISTINCT p.* FROM projects p
            LEFT JOIN project_members pm ON p.id = pm.projectId
            WHERE p.ownerId = ? OR pm.userId = ?
        `, [req.user.userId, req.user.userId]);

        res.json(projects);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
};

const getProjectById = async (req, res) => {
    const { id } = req.params;
    try {
        const db = await initDB();
        const project = await db.get(`
            SELECT p.* FROM projects p
            LEFT JOIN project_members pm ON p.id = pm.projectId
            WHERE p.id = ? AND (p.ownerId = ? OR pm.userId = ?)
        `, [id, req.user.userId, req.user.userId]);

        if (!project) {
            return res.status(404).json({ error: 'Proyecto no encontrado o sin acceso' });
        }

        // Obtener miembros del proyecto
        const members = await db.all(`
            SELECT u.id, u.name, u.email 
            FROM users u
            JOIN project_members pm ON u.id = pm.userId
            WHERE pm.projectId = ?
            UNION
            SELECT id, name, email FROM users WHERE id = ?
        `, [id, project.ownerId]);

        res.json({ ...project, members });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error interno' });
    }
};

const createProject = async (req, res) => {
    const { name, description, memberIds } = req.body;
    try {
        const db = await initDB();
        
        await db.exec('BEGIN TRANSACTION');

        const result = await db.run(
            'INSERT INTO projects (name, description, ownerId) VALUES (?, ?, ?)',
            [name, description || '', req.user.userId]
        );
        const projectId = result.lastID;

        // Añadir miembros
        if (memberIds && Array.isArray(memberIds)) {
            for (const memberId of memberIds) {
                if (memberId !== req.user.userId) {
                    await db.run(
                        'INSERT INTO project_members (projectId, userId) VALUES (?, ?)',
                        [projectId, memberId]
                    );
                }
            }
        }

        await db.exec('COMMIT');

        res.status(201).json({ id: projectId, name, description, ownerId: req.user.userId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error interno' });
    }
};

const updateProject = async (req, res) => {
    const { id } = req.params;
    const { name, description } = req.body;
    try {
        const db = await initDB();
        // Validar propiedad
        const project = await db.get('SELECT * FROM projects WHERE id = ? AND ownerId = ?', [id, req.user.userId]);
        if (!project) return res.status(403).json({ error: 'No tienes permiso o el proyecto no existe' });

        await db.run('UPDATE projects SET name = ?, description = ? WHERE id = ?', [name, description, id]);
        res.json({ id, name, description });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error interno' });
    }
};

module.exports = { getProjects, getProjectById, createProject, updateProject };
