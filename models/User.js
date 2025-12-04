const db = require('../db');

const User = {
  // Find a user by username
  findByUsername(username, callback) {
    const sql = 'SELECT * FROM users WHERE username = ? LIMIT 1';
    db.query(sql, [username], (err, results) => {
      if (err) return callback(err, null);
      if (results.length === 0) return callback(null, null);
      return callback(null, results[0]);
    });
  },

  // Find a user by email (optional, can be useful later)
  getByEmail(email, callback) {
    const sql = 'SELECT * FROM users WHERE email = ?';
    db.query(sql, [email], (err, results) => {
      if (err) return callback(err, null);
      return callback(null, results[0]);
    });
  },

  // Create new user
  create(user, callback) {
    const sql = 'INSERT INTO users (username, email, password, address, contact, role) VALUES (?, ?, ?, ?, ?, ?)';
    db.query(
      sql,
      [user.username, user.email, user.password, user.address, user.contact, user.role],
      (err, results) => {
        if (err) return callback(err);
        callback(null, results);
      }
    );
  },

  // Get all users (optional for admin pages)
  getAll(callback) {
    const sql = 'SELECT * FROM users';
    db.query(sql, (err, results) => {
      if (err) return callback(err, null);
      callback(null, results);
    });
  },

  // Find user by ID (optional for session use)
  findById(id, callback) {
    const sql = 'SELECT * FROM users WHERE id = ?';
    db.query(sql, [id], (err, results) => {
      if (err) return callback(err, null);
      if (results.length === 0) return callback(null, null);
      callback(null, results[0]);
    });
  }
};

module.exports = User;
