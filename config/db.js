/* require("dotenv").config();
const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");

let connection;

function sanitizeSqlDump(sql) {
  return (
    sql
      // destructive remove
      .replace(/^\s*DROP\s+TABLE\s+IF\s+EXISTS\s+.+?;\s*$/gim, "")
      .replace(/^\s*TRUNCATE\s+TABLE\s+.+?;\s*$/gim, "")

      // safe inserts
      .replace(/\bINSERT\s+INTO\b/gi, "INSERT IGNORE INTO")
      .replace(/\bREPLACE\s+INTO\b/gi, "INSERT IGNORE INTO")

      // safe create
      .replace(
        /\bCREATE\s+TABLE\s+(?!IF\s+NOT\s+EXISTS\b)/gi,
        "CREATE TABLE IF NOT EXISTS ",
      )
  );
}

async function dropAllForeignKeys(conn, dbName) {
  const [tables] = await conn.query(
    `SELECT TABLE_NAME 
     FROM information_schema.TABLES 
     WHERE TABLE_SCHEMA = ?`,
    [dbName],
  );

  for (const row of tables) {
    const table = row.TABLE_NAME;

    const [fks] = await conn.query(
      `SELECT CONSTRAINT_NAME 
       FROM information_schema.KEY_COLUMN_USAGE 
       WHERE TABLE_SCHEMA = ? 
         AND TABLE_NAME = ? 
         AND REFERENCED_TABLE_NAME IS NOT NULL`,
      [dbName, table],
    );

    for (const fk of fks) {
      try {
        await conn.query(
          `ALTER TABLE \`${table}\` DROP FOREIGN KEY \`${fk.CONSTRAINT_NAME}\``,
        );
        console.log(`Dropped FK: ${fk.CONSTRAINT_NAME} from ${table}`);
      } catch (err) {
        // ignore if already gone
      }
    }
  }
}

async function initDB() {
  try {
    const dbName = process.env.DB_NAME;

    const tempConnection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
      ssl: { rejectUnauthorized: false },
      multipleStatements: true,
    });

    await tempConnection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await tempConnection.query(`USE \`${dbName}\``);

    console.log("Running SQL file safely...");

    const sqlPath = path.join(__dirname, "..", "medirack.sql");
    let sql = fs.readFileSync(sqlPath, "utf8");

    sql = sanitizeSqlDump(sql);

    // 🔥 STEP 1: disable FK checks
    await tempConnection.query(`SET FOREIGN_KEY_CHECKS = 0`);

    // 🔥 STEP 2: drop existing FKs (fix duplicate FK issue)
    await dropAllForeignKeys(tempConnection, dbName);

    // 🔥 STEP 3: run SQL
    await tempConnection.query(sql);

    // 🔥 STEP 4: enable FK again
    await tempConnection.query(`SET FOREIGN_KEY_CHECKS = 1`);

    console.log("SQL executed successfully");

    await tempConnection.end();

    connection = mysql.createPool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: dbName,
      ssl: { rejectUnauthorized: false },
      waitForConnections: true,
      connectionLimit: 10,
    });

    console.log("Database connected successfully");
  } catch (error) {
    console.error("DB init error:", error);
    process.exit(1);
  }
}

module.exports = {
  initDB,
  query: async (...args) => {
    if (!connection) {
      throw new Error("DB not initialized yet");
    }
    return connection.query(...args);
  },
};
 */



require("dotenv").config();
const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");

let connection;

// ================= SANITIZER =================
function sanitizeSqlDump(sql) {
  return sql
    // ❌ Remove dangerous truncate
    .replace(/^\s*TRUNCATE\s+TABLE\s+.+?;\s*$/gim, "")

    // ❌ Fix MySQL unsupported syntax
    .replace(/CREATE\s+INDEX\s+IF\s+NOT\s+EXISTS/gi, "CREATE INDEX")

    // ✅ Safe insert (avoid duplicate crash)
    .replace(/\bINSERT\s+INTO\b/gi, "INSERT IGNORE INTO")
    .replace(/\bREPLACE\s+INTO\b/gi, "INSERT IGNORE INTO")

    // ✅ Safe table creation
    .replace(
      /\bCREATE\s+TABLE\s+(?!IF\s+NOT\s+EXISTS\b)/gi,
      "CREATE TABLE IF NOT EXISTS "
    );
}

// ================= INIT DB =================
async function initDB() {
  try {
    const dbName = process.env.DB_NAME;

    const tempConnection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
      // ssl: { rejectUnauthorized: false },
      multipleStatements: true, // allowed for SQL dump
    });

    // create DB
    await tempConnection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await tempConnection.query(`USE \`${dbName}\``);

    console.log("Running SQL file safely...");

    const sqlPath = path.join(__dirname, "..", "medirack.sql");
    let sql = fs.readFileSync(sqlPath, "utf8");

    sql = sanitizeSqlDump(sql);

    // 🔥 Disable checks (only here, NOT inside SQL file)
    await tempConnection.query(`SET FOREIGN_KEY_CHECKS = 0`);
    await tempConnection.query(`SET UNIQUE_CHECKS = 0`);

    // 🔥 Execute SQL
    await tempConnection.query(sql);

    // 🔥 Enable checks
    await tempConnection.query(`SET FOREIGN_KEY_CHECKS = 1`);
    await tempConnection.query(`SET UNIQUE_CHECKS = 1`);

    console.log("SQL executed successfully");

    await tempConnection.end();
 
    // ================= POOL =================
    connection = mysql.createPool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: dbName,
      // ssl: { rejectUnauthorized: false },
      waitForConnections: true,
      connectionLimit: 10,
    });

    console.log("Database connected successfully");

  } catch (error) {
    console.error("DB init error:", error.message);
    process.exit(1);
  }
}

// ================= EXPORT =================
module.exports = {
  initDB,

  query: async (...args) => {
    if (!connection) {
      throw new Error("DB not initialized yet");
    }
    return connection.query(...args);
  },
};