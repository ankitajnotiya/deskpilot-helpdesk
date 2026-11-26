const { EventEmitter } = require('events');

const EVENTS = {
  TICKET_CREATED: 'ticket.created',
  TICKET_UPDATED: 'ticket.updated',
  STATUS_CHANGED: 'ticket.status_changed',
  COMMENT_ADDED: 'comment.added',
  TICKET_RESOLVED: 'ticket.resolved',
  TICKET_DELETED: 'ticket.deleted',
};

const bus = new EventEmitter();

// Controllers call emit() after the DB write succeeds. Handlers run asynchronously
// and can never fail the HTTP request (errors are logged and swallowed).
function emit(event, payload) {
  setImmediate(() => bus.emit(event, payload));
}

module.exports = { bus, emit, EVENTS };
