const Product = require('../models/Product');

const ProductController = {

  list(req, res) {
    Product.getAll(function(err, products) {
      if (err) return res.status(500).json({ error: 'Failed to retrieve products.' });
      res.json(products);
    });
  },

  getById(req, res) {
    const id = req.params.id;
    if (!id) return res.status(400).json({ error: 'Missing productId parameter.' });

    Product.getById(id, function(err, product) {
      if (err) return res.status(500).json({ error: 'Failed to retrieve product.' });
      if (!product) return res.status(404).json({ error: 'Product not found.' });
      res.json(product);
    });
  },

  add(req, res) {
    const newProduct = {
      id: req.body.id,
      productName: req.body.productName,
      quantity: req.body.quantity,
      price: req.body.price,
      image: req.body.image
    };

    if (!newProduct.productName) {
      return res.status(400).json({ error: 'Product name is required.' });
    }

    Product.add(newProduct, function(err, result) {
      if (err) return res.status(500).json({ error: 'Failed to add product.' });
      res.json({ message: 'Product added.', id: result.insertId });
    });
  },

  update(req, res) {
    const id = req.params.id;
    if (!id) return res.status(400).json({ error: 'Missing productId parameter.' });

    const updatedProduct = {
      productName: req.body.productName,
      quantity: req.body.quantity,
      price: req.body.price,
      image: req.body.image
    };

    Product.update(id, updatedProduct, function(err, result) {
      if (err) return res.status(500).json({ error: 'Failed to update product.' });
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Product not found.' });
      }
      res.json({ message: 'Product updated.' });
    });
  },

  delete(req, res) {
    const id = req.params.id;
    if (!id) return res.status(400).json({ error: 'Missing productId parameter.' });

    Product.delete(id, function(err, result) {
      if (err) return res.status(500).json({ error: 'Failed to delete product.' });
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Product not found.' });
      }
      res.json({ message: 'Product deleted.' });
    });
  }
};

module.exports = ProductController;
