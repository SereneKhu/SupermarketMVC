const mysql = require('mysql2');
require('dotenv').config(); // Load variables from .env

//Database connection details
const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'Republic_C207',
    database: process.env.DB_NAME || 'c372_supermarketdb'
});

//Connecting to database
db.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err);
        return;
    }
    console.log('Connected to MySQL database');
});

module.exports = db;

