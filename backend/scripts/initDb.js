// Run once: npm run db:init  -> creates the database and table from sql/schema.sql
import 'dotenv/config'
import fs from 'node:fs'
import mysql from 'mysql2/promise'

const conn = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  multipleStatements: true,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
})
await conn.query(fs.readFileSync(new URL('../sql/schema.sql', import.meta.url), 'utf8'))
console.log('Database and table ready')
await conn.end()
