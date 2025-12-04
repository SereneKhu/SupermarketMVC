const User = require('../models/User');
const bcrypt = require('bcrypt');

const UserController = {
  // === CREATE USER (Admin adds user) ===
  create(req, res) {
    const { username, email, password, address, contact, role } = req.body;

    bcrypt.hash(password, 10, function (err, hash) {
      if (err) throw err;

      const newUser = {
        username: username,
        email: email,
        password: hash,
        address: address,
        contact: contact,
        role: role || 'user'
      };

      User.create(newUser, function (err) {
        if (err) throw err;
        req.flash('success_msg', 'User created successfully.');
        res.redirect('/users');
      });
    });
  },

  // view users
  list(req, res) {
    User.getAll(function (err, rows) {
      if (err) throw err;
      res.render('users', { users: rows });
    });
  },

  // view users by id
  getById(req, res) {
    const id = req.params.id;
    User.getById(id, function (err, rows) {
      if (err) throw err;
      res.render('users', { user: rows[0] });
    });
  },

  // update users
  update(req, res) {
    const id = req.params.id;
    const updatedUser = {
      username: req.body.username,
      email: req.body.email,
      password: req.body.password, 
      address: req.body.address,
      contact: req.body.contact,
      role: req.body.role
    };

    if (updatedUser.password && updatedUser.password.length > 0) {
      bcrypt.hash(updatedUser.password, 10, function (err, hash) {
        if (err) throw err;
        updatedUser.password = hash;
        User.update(id, updatedUser, function (err) {
          if (err) throw err;
          req.flash('success_msg', 'User updated successfully.');
          res.redirect('/users');
        });
      });
    } else {
      delete updatedUser.password; 
      User.update(id, updatedUser, function (err) {
        if (err) throw err;
        req.flash('success_msg', 'User updated successfully.');
        res.redirect('/users');
      });
    }
  },

  // delete users
  delete(req, res) {
    const id = req.params.id;
    User.delete(id, function (err) {
      if (err) throw err;
      req.flash('success_msg', 'User deleted successfully.');
      res.redirect('/users');
    });
  },  

  // clear cart
  clearCart(req, res) {
    req.session.cart = []; 
    req.flash('success_msg', 'Shopping cart cleared successfully.');
    res.redirect('/cart');
  }
};

module.exports = UserController;
