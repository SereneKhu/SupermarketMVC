// ...existing code...
const db = require('../db');

/**
 * Function-based Student model using callback style.
 * Methods:
 *  - getAll(callback)
 *  - getById(studentId, callback)
 *  - add(student, callback)
 *  - update(studentId, student, callback)
 *  - delete(studentId, callback)
 */
const ProductModel = {
  getAll(callback) {
    const sql = 'SELECT id, productName, quantity, price, image FROM products';
    db.query(sql, (err, results) => callback(err, results));
  },

  getById(id, callback) {
    const sql = 'SELECT id, productName, quantity, price, image FROM products WHERE id = ?';
    db.query(sql, [id], (err, results) => callback(err, results && results[0]));
  },

  add(product, callback) {
    // product: { productName, quantity, price, image }
    const sql = 'INSERT INTO products (productName, quantity, price, image) VALUES (?, ?, ?, ?)';
    const params = [product.productName, product.quantity, product.price, product.image];
    db.query(sql, params, (err, result) => callback(err, result));
  },

  update(id, product, callback) {
    // product: { productName, quantity, price, image }
    const sql = 'UPDATE products SET productName = ?, quantity = ?, price = ?, image = ? WHERE id = ?';
    const params = [product.productName, product.quantity, product.price, product.image, id];
    db.query(sql, params, (err, result) => callback(err, result));
  },

  delete(id, callback) {
    const sql = 'DELETE FROM products WHERE id = ?';
    db.query(sql, [id], (err, result) => callback(err, result));
  }
};

module.exports = ProductModel;
