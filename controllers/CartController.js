const CartController = {

  addToCart(req, res) {
    const productId = req.params.id;
    const quantity = parseInt(req.body.quantity);

    if (!req.session.cart) {
      req.session.cart = [];
    }

    // find by == because DB returns numbers, params return strings
    const itemIndex = req.session.cart.findIndex(function (item) {
      return item.id == productId;
    });

    if (itemIndex !== -1) {
      req.session.cart[itemIndex].quantity += quantity;
    } else {
      req.session.cart.push({
        id: productId,
        quantity: quantity
      });
    }

    res.redirect('/cart');
  },

  viewCart(req, res) {
    const cart = req.session.cart || [];

    Product.getAll(function (err, products) {
      if (err) {
        return res.status(500).send('Error loading cart.');
      }

      const cartDetails = cart.map(function (cItem) {
        const prod = products.find(function (p) {
          return p.id == cItem.id;
        });

        if (!prod) {
          return null;
        }

        return {
          id: prod.id,
          productName: prod.productName,
          price: prod.price,
          quantity: cItem.quantity,
          total: prod.price * cItem.quantity,
          image: prod.image
        };
      }).filter(function (item) { return item !== null; });

      res.render('cart', { 
        cart: cartDetails,
        user: req.session.user
      });
    });
  }

};

module.exports = CartController;
