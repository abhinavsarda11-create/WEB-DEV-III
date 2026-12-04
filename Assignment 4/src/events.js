const EventEmitter = require("events");

const appEvents = new EventEmitter();

appEvents.on("user:registered", (user) => {
  console.log(`[EVENT] New user registered: ${user.email}`);
});

appEvents.on("user:logged-in", (user) => {
  console.log(`[EVENT] User logged in: ${user.email}`);
});

appEvents.on("note:created", (note) => {
  console.log(`[EVENT] Note created: ${note.id}`);
});

appEvents.on("chat:message", (message) => {
  console.log(`[EVENT] Chat message from ${message.username}: ${message.text}`);
});

module.exports = appEvents;
