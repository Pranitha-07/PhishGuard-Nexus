const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
}

const adapter = new FileSync(path.join(dataDir, 'db.json'));
const db = low(adapter);

// Set some defaults (required if your JSON file is empty)
db.defaults({
    threats: [],
    campaigns: [],
    honeypotLogs: [],
    stats: {
        totalThreats: 0,
        protectedUsers: 542,
        timeWasted: 0,
        intelligencePoints: 0
    }
}).write();

module.exports = db;
