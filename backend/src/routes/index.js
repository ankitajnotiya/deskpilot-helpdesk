const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const s = require('../utils/schemas');
const auth = require('../controllers/auth');
const tickets = require('../controllers/tickets');
const misc = require('../controllers/misc');

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts, try again later' } });

router.get('/health', (_req, res) => res.json({ status: 'ok' }));

router.post('/auth/register', authLimiter, validate(s.register), auth.register);
router.post('/auth/login', authLimiter, validate(s.login), auth.login);
router.get('/auth/me', authenticate, auth.me);

router.use(authenticate);

router.get('/tickets', validate(s.listTickets, 'query'), tickets.list);
router.post('/tickets', validate(s.createTicket), tickets.create);
router.get('/tickets/:id(\\d+)', tickets.get);
router.patch('/tickets/:id(\\d+)', tickets.update); // body validated per-role inside controller
router.delete('/tickets/:id(\\d+)', tickets.remove);
router.post('/tickets/:id(\\d+)/comments', validate(s.comment), tickets.addComment);

router.get('/stats', misc.stats);
router.get('/activity', misc.activity);
router.get('/notifications', misc.notifications);
router.patch('/notifications/read-all', misc.markAllRead);
router.get('/admin/users', authorize('admin'), misc.users);

module.exports = router;
