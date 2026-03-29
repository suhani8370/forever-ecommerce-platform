import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db;

export const connectSQLite = async () => {
    if (db) return db;

    db = await open({
        filename: path.join(__dirname, '../../database.sqlite'),
        driver: sqlite3.Database
    });

    // Create Users Table
    await db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            cartData TEXT DEFAULT '{}'
        )
    `);

    // Create Products Table
    await db.exec(`
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            price REAL NOT NULL,
            image TEXT NOT NULL,
            category TEXT NOT NULL,
            subCategory TEXT NOT NULL,
            sizes TEXT NOT NULL,
            bestseller BOOLEAN DEFAULT 0,
            date INTEGER NOT NULL
        )
    `);

    // Create Orders Table
    await db.exec(`
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            userId INTEGER NOT NULL,
            items TEXT NOT NULL,
            amount REAL NOT NULL,
            address TEXT NOT NULL,
            status TEXT DEFAULT 'Order Placed',
            paymentMethod TEXT NOT NULL,
            payment BOOLEAN DEFAULT 0,
            date INTEGER NOT NULL,
            FOREIGN KEY (userId) REFERENCES users(id)
        )
    `);

    console.log("SQLite Database Connected & Tables Created");
    return db;
};

export const getDB = () => {
    if (!db) {
        throw new Error("Database not initialized. Call connectSQLite first.");
    }
    return db;
};
