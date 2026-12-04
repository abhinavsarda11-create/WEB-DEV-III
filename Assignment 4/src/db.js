const fs = require("fs");
const path = require("path");

const dataDirectory = path.join(__dirname, "..", "data");
const databaseFile = path.join(dataDirectory, "db.json");

function initializeDatabase() {
  if (!fs.existsSync(dataDirectory)) {
    fs.mkdirSync(dataDirectory, { recursive: true });
  }

  if (!fs.existsSync(databaseFile)) {
    fs.writeFileSync(
      databaseFile,
      JSON.stringify({ users: [], notes: [], messages: [] }, null, 2)
    );
  }
}

function readDatabase() {
  initializeDatabase();
  return JSON.parse(fs.readFileSync(databaseFile, "utf8"));
}

function writeDatabase(database) {
  initializeDatabase();
  const temporaryFile = `${databaseFile}.tmp`;
  fs.writeFileSync(temporaryFile, JSON.stringify(database, null, 2));
  fs.renameSync(temporaryFile, databaseFile);
}

module.exports = { readDatabase, writeDatabase };
