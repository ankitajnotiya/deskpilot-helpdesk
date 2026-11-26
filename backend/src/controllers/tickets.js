const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { emit, EVENTS } = require('../events/bus');

const SELECT = `SELECT t.*, u.name AS user_name, u.email AS user_email,
  (SELECT COUNT(*)::int FROM comments c WHERE c.ticket_id=t.id) AS comment_count
  FROM tickets t JOIN users u ON u.id=t.user_id`;

async function getAccessible(id, user) {
  const { rows } = await query(`${SELECT} WHERE t.id=$1`, [id]);
  const ticket = rows[0];
  // 404 (not 403) for other people's tickets so ids can't be probed.
  if (!ticket || (user.role !== 'admin' && ticket.user_id !== user.id)) throw new ApiError(404, 'Ticket not found');
  return ticket;
}

exports.list = asyncHandler(async (req, res) => {
  const q = req.validQuery;
  const where = [];
  const params = [];
  const add = (sql, v) => { params.push(v); where.push(sql.replace('?', `$${params.length}`)); };

  if (req.user.role !== 'admin') add('t.user_id = ?', req.user.id);
  else if (q.userId) add('t.user_id = ?', q.userId);
  if (q.status) add('t.status = ?', q.status);
  if (q.priority) add('t.priority = ?', q.priority);
  if (q.category) add('t.category = ?', q.category);
  if (q.search) {
    params.push(`%${q.search}%`);
    where.push(`(t.title ILIKE $${params.length} OR t.description ILIKE $${params.length})`);
  }

  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const dir = q.order === 'asc' ? 'ASC' : 'DESC';
  const orderBy = q.sort === 'priority'
    ? `CASE t.priority WHEN 'urgent' THEN 4 WHEN 'high' THEN 3 WHEN 'medium' THEN 2 ELSE 1 END ${dir}, t.created_at DESC`
    : `t.${q.sort} ${dir}`;

  const total = (await query(`SELECT COUNT(*)::int AS n FROM tickets t ${clause}`, params)).rows[0].n;
  const { rows } = await query(
    `${SELECT} ${clause} ORDER BY ${orderBy} LIMIT ${q.limit} OFFSET ${(q.page - 1) * q.limit}`,
    params
  );
  res.json({ data: rows, pagination: { page: q.page, limit: q.limit, total, pages: Math.max(1, Math.ceil(total / q.limit)) } });
});

exports.create = asyncHandler(async (req, res) => {
  const { title, description, category, priority } = req.body;
  const { rows } = await query(
    `INSERT INTO tickets (title,description,category,priority,user_id) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [title, description, category, priority, req.user.id]
  );
  emit(EVENTS.TICKET_CREATED, { ticket: rows[0], actor: req.user });
  res.status(201).json({ ticket: rows[0] });
});

exports.get = asyncHandler(async (req, res) => {
  const ticket = await getAccessible(req.params.id, req.user);
  const comments = (await query(
    `SELECT c.id, c.body, c.created_at, u.id AS user_id, u.name AS user_name, u.role AS user_role
     FROM comments c JOIN users u ON u.id=c.user_id WHERE c.ticket_id=$1 ORDER BY c.created_at ASC`, [ticket.id])).rows;
  const activity = (await query(
    `SELECT a.id, a.event_type, a.message, a.created_at FROM activity_logs a WHERE a.ticket_id=$1 ORDER BY a.created_at DESC LIMIT 30`,
    [ticket.id])).rows;
  res.json({ ticket, comments, activity });
});

exports.update = asyncHandler(async (req, res) => {
  const ticket = await getAccessible(req.params.id, req.user);
  const isAdmin = req.user.role === 'admin';
  const body = req.body;

  // Role-specific field rules: users edit content (only while open), admins manage workflow.
  const { userUpdateTicket, adminUpdateTicket } = require('../utils/schemas');
  const schema = isAdmin ? adminUpdateTicket : userUpdateTicket;
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, 'Validation failed', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
  }
  if (!isAdmin && ticket.status !== 'open') throw new ApiError(403, 'Only open tickets can be edited');

  const changes = {};
  for (const [k, v] of Object.entries(parsed.data)) if (ticket[k] !== v) changes[k] = { from: ticket[k], to: v };
  if (!Object.keys(changes).length) return res.json({ ticket });

  const sets = [];
  const params = [];
  for (const [k, c] of Object.entries(changes)) { params.push(c.to); sets.push(`${k}=$${params.length}`); }
  if (changes.status) sets.push(changes.status.to === 'resolved' ? 'resolved_at=now()' : 'resolved_at=NULL');
  params.push(ticket.id);
  const { rows } = await query(`UPDATE tickets SET ${sets.join(', ')}, updated_at=now() WHERE id=$${params.length} RETURNING *`, params);
  const updated = rows[0];

  const { status, ...rest } = changes;
  if (Object.keys(rest).length) emit(EVENTS.TICKET_UPDATED, { ticket: updated, actor: req.user, meta: { changes: rest } });
  if (status) {
    emit(EVENTS.STATUS_CHANGED, { ticket: updated, actor: req.user, meta: { from: status.from, to: status.to } });
    if (status.to === 'resolved') emit(EVENTS.TICKET_RESOLVED, { ticket: updated, actor: req.user });
  }
  res.json({ ticket: updated });
});

exports.remove = asyncHandler(async (req, res) => {
  const ticket = await getAccessible(req.params.id, req.user);
  if (req.user.role !== 'admin' && ticket.status !== 'open') throw new ApiError(403, 'Only open tickets can be deleted');
  await query('DELETE FROM tickets WHERE id=$1', [ticket.id]);
  emit(EVENTS.TICKET_DELETED, { ticket, actor: req.user });
  res.status(204).end();
});

exports.addComment = asyncHandler(async (req, res) => {
  const ticket = await getAccessible(req.params.id, req.user);
  if (ticket.status === 'closed') throw new ApiError(409, 'This ticket is closed');
  const { rows } = await query(
    `INSERT INTO comments (ticket_id,user_id,body) VALUES ($1,$2,$3) RETURNING id, body, created_at`,
    [ticket.id, req.user.id, req.body.body]
  );
  await query('UPDATE tickets SET updated_at=now() WHERE id=$1', [ticket.id]);
  emit(EVENTS.COMMENT_ADDED, { ticket, actor: req.user, meta: { commentId: rows[0].id } });
  res.status(201).json({ comment: { ...rows[0], user_id: req.user.id, user_name: req.user.name, user_role: req.user.role } });
});
