const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const path = require('path');

let dbPromise = null;

async function initDB() {
    if (dbPromise) return dbPromise;
    
    dbPromise = open({
        filename: path.join(__dirname, '../../database.sqlite'),
        driver: sqlite3.Database
    }).then(async (db) => {
        // Habilitar foreign keys
        await db.exec('PRAGMA foreign_keys = ON;');
        
        await db.exec(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS projects (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                description TEXT,
                creationDate DATETIME DEFAULT CURRENT_TIMESTAMP,
                ownerId INTEGER NOT NULL,
                FOREIGN KEY (ownerId) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS project_members (
                projectId INTEGER NOT NULL,
                userId INTEGER NOT NULL,
                PRIMARY KEY (projectId, userId),
                FOREIGN KEY (projectId) REFERENCES projects (id) ON DELETE CASCADE,
                FOREIGN KEY (userId) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS tickets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT,
                status TEXT NOT NULL DEFAULT 'Pendiente',
                projectId INTEGER NOT NULL,
                assigneeId INTEGER NOT NULL,
                creationDate DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (projectId) REFERENCES projects (id) ON DELETE CASCADE,
                FOREIGN KEY (assigneeId) REFERENCES users (id) ON DELETE RESTRICT
            );
        `);
        return db;
    });

    return dbPromise;
}

module.exports = { initDB };
