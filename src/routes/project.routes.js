const { Router } = require('express');
const { z } = require('zod');
const { getProjects, getProjectById, createProject, updateProject } = require('../controllers/project.controller');
const { validateSchema } = require('../middlewares/validate.middleware');
const { authMiddleware } = require('../middlewares/auth.middleware');

const router = Router();

router.use(authMiddleware);

const projectSchema = z.object({
    name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
    description: z.string().optional(),
    memberIds: z.array(z.number()).optional()
});

router.get('/', getProjects);
router.get('/:id', getProjectById);
router.post('/', validateSchema(projectSchema), createProject);
router.put('/:id', validateSchema(projectSchema), updateProject);

module.exports = router;
