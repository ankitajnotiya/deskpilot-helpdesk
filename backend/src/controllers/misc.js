const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

exports.stats = asyncHandler(async (req, res) => {
  const admin = req.user.role === 'admin';
  const scope = admin ? '' : 'WHERE user_id = $1';
  const p = admin ? [] : [req.user.id];
  const group = async (col) =>
    Object.fromEntries((await query(`SELECT ${col} AS k, COUNT(*)::int AS n FROM tickets ${scope} GROUP BY ${col}`, p)).rows.map((r) => [r.k, r.n]));
  const [byStatus, byPriority] = await Promise.all([group('status'), group('priority')]);
  const daily = (await query(
    `SELECT to_char(d::date,'Dy') AS day, COALESCE(c.n,0)::int AS count FROM generate_series(current_date-6, current_date, '1 day') d
     LEFT JOIN (SELECT created_at::date AS day, COUNT(*) n FROM tickets ${scope ? scope + ' AND' : 'WHERE'} created_at >= current_date-6 GROUP BY 1) c ON c.day=d::date
     ORDER BY d`, p)).rows;
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  res.json({ total, byStatus, byPriority, daily });
});

exports.activity = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const sql = req.user.role === 'admin'
    ? `SELECT id, ticket_id, event_type, message, created_at FROM activity_logs ORDER BY created_at DESC LIMIT $1`
    : `SELECT a.id, a.ticket_id, a.event_type, a.message, a.created_at FROM activity_logs a
       WHERE a.actor_id=$2 OR a.ticket_id IN (SELECT id FROM tickets WHERE user_id=$2) OR (a.meta->>'ownerId')::int=$2
       ORDER BY a.created_at DESC LIMIT $1`;
  const { rows } = await query(sql, req.user.role === 'admin' ? [limit] : [limit, req.user.id]);
  res.json({ data: rows });
});

exports.notifications = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT id, ticket_id, message, is_read, created_at FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50`, [req.user.id]);
  res.json({ data: rows, unread: rows.filter((r) => !r.is_read).length });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  await query('UPDATE notifications SET is_read=true WHERE user_id=$1', [req.user.id]);
  res.status(204).end();
});

exports.users = asyncHandler(async (_req, res) => {
  const { rows } = await query(`SELECT id,name,email FROM users WHERE role='user' ORDER BY name`);
  res.json({ data: rows });
});
