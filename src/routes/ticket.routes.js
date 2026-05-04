const { Router } = require('express');
const { z } = require('zod');
const { getTickets, createTicket, updateTicket } = require('../controllers/ticket.controller');
const { validateSchema } = require('../middlewares/validate.middleware');
const { authMiddleware } = require('../middlewares/auth.middleware');

const router = Router({ mergeParams: true }); // Para acceder a :projectId

router.use(authMiddleware);

const ticketSchema = z.object({
    title: z.string().min(3, 'El título debe tener al menos 3 caracteres'),
    description: z.string().optional(),
    assigneeId: z.number({ required_error: 'Debe asignar un responsable' })
});

const updateTicketSchema = z.object({
    title: z.string().min(3).optional(),
    description: z.string().optional(),
    status: z.enum(['Pendiente', 'En Progreso', 'Completado']).optional(),
    assigneeId: z.number().optional()
});

router.get('/', getTickets);
router.post('/', validateSchema(ticketSchema), createTicket);
router.put('/:id', validateSchema(updateTicketSchema), updateTicket);

module.exports = router;
