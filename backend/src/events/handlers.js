const { query } = require('../config/db');
const { bus, EVENTS } = require('./bus');

const safe = (fn) => async (payload) => {
  try {
    await fn(payload);
  } catch (e) {
    console.error('[event handler]', e.message);
  }
};

async function log(type, { ticket, actor, meta = {} }, message) {
  await query(
    `INSERT INTO activity_logs (ticket_id, actor_id, event_type, message, meta) VALUES ($1,$2,$3,$4,$5)`,
    [ticket.id, actor.id, type, message, JSON.stringify({ title: ticket.title, ...meta })]
  );
}

async function notify(userIds, ticket, message, exceptId) {
  const ids = [...new Set(userIds)].filter((id) => id && id !== exceptId);
  for (const id of ids) {
    await query(`INSERT INTO notifications (user_id, ticket_id, message) VALUES ($1,$2,$3)`, [id, ticket.id, message]);
  }
}

const adminIds = async () => (await query(`SELECT id FROM users WHERE role='admin'`)).rows.map((r) => r.id);

function registerHandlers() {
  bus.on(EVENTS.TICKET_CREATED, safe(async (p) => {
    await log('ticket_created', p, `${p.actor.name} created ticket "${p.ticket.title}"`);
    await notify(await adminIds(), p.ticket, `New ticket #${p.ticket.id}: ${p.ticket.title}`, p.actor.id);
  }));

  bus.on(EVENTS.TICKET_UPDATED, safe(async (p) => {
    const fields = Object.keys(p.meta?.changes || {}).join(', ');
    await log('ticket_updated', p, `${p.actor.name} updated ${fields} on ticket #${p.ticket.id}`);
    const targets = p.actor.role === 'admin' ? [p.ticket.user_id] : await adminIds();
    await notify(targets, p.ticket, `Ticket #${p.ticket.id} was updated (${fields})`, p.actor.id);
  }));

  bus.on(EVENTS.STATUS_CHANGED, safe(async (p) => {
    const { from, to } = p.meta;
    await log('status_changed', p, `${p.actor.name} changed status ${from} → ${to} on ticket #${p.ticket.id}`);
    await notify([p.ticket.user_id], p.ticket, `Your ticket #${p.ticket.id} moved to "${to.replace('_', ' ')}"`, p.actor.id);
  }));

  bus.on(EVENTS.TICKET_RESOLVED, safe(async (p) => {
    await log('ticket_resolved', p, `Ticket #${p.ticket.id} was marked resolved by ${p.actor.name}`);
    await notify([p.ticket.user_id], p.ticket, `Good news — ticket #${p.ticket.id} has been resolved`, p.actor.id);
  }));

  bus.on(EVENTS.COMMENT_ADDED, safe(async (p) => {
    await log('comment_added', p, `${p.actor.name} commented on ticket #${p.ticket.id}`);
    const targets = p.actor.role === 'admin' ? [p.ticket.user_id] : await adminIds();
    await notify(targets, p.ticket, `${p.actor.name} commented on ticket #${p.ticket.id}`, p.actor.id);
  }));

  bus.on(EVENTS.TICKET_DELETED, safe(async (p) => {
    await query(
      `INSERT INTO activity_logs (ticket_id, actor_id, event_type, message, meta) VALUES (NULL,$1,'ticket_deleted',$2,$3)`,
      [p.actor.id, `${p.actor.name} deleted ticket "${p.ticket.title}"`, JSON.stringify({ title: p.ticket.title, ownerId: p.ticket.user_id })]
    );
  }));
}

module.exports = { registerHandlers };
