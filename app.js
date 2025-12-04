// ------------------------- Dependencies -------------------------
const express = require('express');
const mysql = require('mysql2');
const session = require('express-session');
const flash = require('connect-flash');
const multer = require('multer');
const PDFDocument = require('pdfkit');
const fs = require('fs');

const app = express();


// ------------------------- Multer Setup -------------------------
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/images');
    },
    filename: (req, file, cb) => {
        cb(null, file.originalname);
    }
});
const upload = multer({ storage: storage });


// ------------------------- MySQL Connection -------------------------
const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Republic_C207',
    database: 'c372_supermarketdb'
});

connection.connect(err => {
    if (err) {
        console.error('Error connecting to MySQL:', err);
        return;
    }
    console.log('Connected to MySQL database');
});


// ------------------------- Express Setup -------------------------
app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use(express.urlencoded({ extended: false }));


// ------------------------- Session & Flash -------------------------
app.use(session({
    secret: 'secret',
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 }
}));
app.use(flash());


// ------------------------- Middleware -------------------------
const checkAuthenticated = (req, res, next) => {
    if (req.session.user) return next();
    req.flash('error', 'Please log in to view this resource');
    res.redirect('/login');
};

const checkAdmin = (req, res, next) => {
    if (req.session.user && req.session.user.role === 'admin') return next();
    req.flash('error', 'Access denied');
    res.redirect('/shopping');
};

const validateRegistration = (req, res, next) => {
    const { username, email, password, address, contact, role } = req.body;

    if (!username || !email || !password || !address || !contact || !role) {
        return res.status(400).send('All fields are required.');
    }
    if (password.length < 6) {
        req.flash('error', 'Password should be at least 6 characters');
        req.flash('formData', req.body);
        return res.redirect('/register');
    }
    next();
};


// ------------------------- Routes -------------------------

// Home
app.get('/', (req, res) => {
    res.render('index', { user: req.session.user });
});


// Register
app.get('/register', (req, res) => {
    res.render('register', {
        messages: req.flash('error'),
        formData: req.flash('formData')[0]
    });
});

app.post('/register', validateRegistration, (req, res) => {
    const { username, email, password, address, contact, role } = req.body;

    const sql = `
        INSERT INTO users (username, email, password, address, contact, role)
        VALUES (?, ?, SHA1(?), ?, ?, ?)
    `;

    connection.query(sql, [username, email, password, address, contact, role], (err) => {
        if (err) throw err;
        req.flash('success', 'Registration successful! Please log in.');
        res.redirect('/login');
    });
});


// Login
app.get('/login', (req, res) => {
    res.render('login', {
        messages: req.flash('success'),
        errors: req.flash('error')
    });
});

app.post('/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        req.flash('error', 'All fields are required.');
        return res.redirect('/login');
    }

    const sql = 'SELECT * FROM users WHERE email = ? AND password = SHA1(?)';

    connection.query(sql, [email, password], (err, results) => {
        if (err) throw err;

        if (results.length > 0) {
            req.session.user = results[0];
            res.redirect(req.session.user.role === 'user' ? '/shopping' : '/inventory');
        } else {
            req.flash('error', 'Invalid email or password.');
            res.redirect('/login');
        }
    });
});


// Shopping page
app.get('/shopping', checkAuthenticated, (req, res) => {
    connection.query('SELECT * FROM products', (error, results) => {
        if (error) throw error;
        res.render('shopping', {
            user: req.session.user,
            products: results
        });
    });
});

// Shopping page add single product
app.post("/shopping/:productID", checkAuthenticated, (req, res) => {
    const productID = Number(req.params.productID);

    if (!req.session.cart) {
        req.session.cart = [];
    }

    const existing = req.session.cart.find(item => item.id === productID);

    if (existing) {
        existing.quantity += 1;
    } else {
        req.session.cart.push({ id: productID, quantity: 1 });
    }

    req.flash("success", "Item added to cart!");
    res.redirect("/shopping");
});



// Cart page
app.get("/cart", checkAuthenticated, (req, res) => {
    const sessionCart = req.session.cart || [];

    if (sessionCart.length === 0) {
        return res.render("cart", { cart: [], user: req.session.user });
    }

    const ids = sessionCart.map(item => item.id);

    connection.query("SELECT * FROM products WHERE id IN (?)", [ids], (err, products) => {
        if (err) return res.status(500).send("DB error");

        // Merge DB product data with cart quantity
        const cart = products.map(product => {
            const found = sessionCart.find(item => item.id === product.id);
            return {
                ...product,
                quantity: found.quantity,
                subtotal: product.price * found.quantity
            };
        });

        res.render("cart", { cart, user: req.session.user });
    });
});



// Add multiple items to cart
app.post("/cart", checkAuthenticated, (req, res) => {
    const cart = [];

    // Get all products to match form fields
    connection.query("SELECT * FROM products", (err, products) => {
        if (err) return res.status(500).send("DB error");

        products.forEach(product => {
            const qty = Number(req.body["qty_" + product.id]);
            if (qty > 0) {
                cart.push({
                    id: product.id,
                    productName: product.productName,
                    price: product.price,
                    image: product.image,
                    quantity: qty,
                    subtotal: product.price * qty
                });
            }
        });

        req.session.cart = cart;
        res.redirect("/cart");
    });
});

// Clear cart
app.post('/clear-cart', checkAuthenticated, (req, res) => {
    req.session.cart = [];
    res.redirect('/cart');
});


// Logout
app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});


// Product details
app.get('/product/:id', checkAuthenticated, (req, res) => {
    const productId = req.params.id;

    connection.query('SELECT * FROM products WHERE id = ?', [productId], (error, results) => {
        if (error) throw error;

        if (results.length === 0) return res.status(404).send('Product not found');

        res.render('product', {
            product: results[0],
            user: req.session.user
        });
    });
});


// ------------------------- Admin: Inventory -------------------------
app.get('/inventory', checkAuthenticated, checkAdmin, (req, res) => {
    connection.query('SELECT * FROM products', (error, results) => {
        if (error) throw error;

        res.render('inventory', {
            products: results,
            user: req.session.user
        });
    });
});


// Add Product
app.get('/addProduct', checkAuthenticated, checkAdmin, (req, res) => {
    res.render('addProduct', { user: req.session.user });
});

app.post('/addProduct', checkAuthenticated, checkAdmin, upload.single('image'), (req, res) => {
    const { name, quantity, price } = req.body;
    const image = req.file ? req.file.filename : null;

    const sql = `
        INSERT INTO products (productName, quantity, price, image)
        VALUES (?, ?, ?, ?)
    `;

    connection.query(sql, [name, quantity, price, image], error => {
        if (error) return res.status(500).send('Error adding product');
        res.redirect('/inventory');
    });
});


// Update Product
app.get('/updateProduct/:id', checkAuthenticated, checkAdmin, (req, res) => {
    const id = req.params.id;

    connection.query('SELECT * FROM products WHERE id = ?', [id], (error, results) => {
        if (error) throw error;

        if (results.length === 0) return res.status(404).send('Product not found');

        res.render('updateProduct', {
            product: results[0],
            user: req.session.user
        });
    });
});

app.post('/updateProduct/:id', checkAuthenticated, checkAdmin, upload.single('image'), (req, res) => {
    const id = req.params.id;
    const { name, quantity, price } = req.body;
    let image = req.body.currentImage;

    if (req.file) image = req.file.filename;

    const sql = `
        UPDATE products 
        SET productName = ?, quantity = ?, price = ?, image = ?
        WHERE id = ?
    `;

    connection.query(sql, [name, quantity, price, image, id], error => {
        if (error) return res.status(500).send('Error updating product');
        res.redirect('/inventory');
    });
});


// Delete Product
app.get('/deleteProduct/:id', checkAuthenticated, checkAdmin, (req, res) => {
    const id = req.params.id;

    connection.query('DELETE FROM products WHERE id = ?', [id], error => {
        if (error) return res.status(500).send('Error deleting product');
        res.redirect('/inventory');
    });
});


// Invoice Page
app.get("/invoice", checkAuthenticated, (req, res) => {
    const cart = req.session.invoiceCart || [];

    if (cart.length === 0) {
        req.flash("error", "No items to invoice.");
        return res.redirect("/cart");
    }

    res.render("invoice", { cart, user: req.session.user });
});


// ------------------------- Download Invoice PDF -------------------------
app.get('/invoicedownload', checkAuthenticated, (req, res) => {
    const cart = req.session.invoiceCart || [];
    if (cart.length === 0) return res.send('No invoice available.');

    if (!fs.existsSync('./public/invoices')) {
        fs.mkdirSync('./public/invoices', { recursive: true });
    }

    const fileName = `invoice_${Date.now()}.pdf`;
    const filePath = `./public/invoices/${fileName}`;

    const doc = new PDFDocument();
    const stream = fs.createWriteStream(filePath);

    stream.on('error', () => res.status(500).send('Error generating PDF.'));

    doc.pipe(stream);

    doc.fontSize(20).text('Grocerial Invoice', { align: 'center' });
    doc.moveDown();

    doc.fontSize(12).text(`Customer: ${req.session.user.username}`);
    doc.text(`Email: ${req.session.user.email}`);
    doc.moveDown();
    doc.text(`Items Purchased:`, { underline: true });

    let total = 0;

    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        doc.moveDown(0.5);
        doc.text(`${item.productName} x${item.quantity}  $${item.price.toFixed(2)} = $${itemTotal.toFixed(2)}`);
    });

    doc.moveDown();
    doc.font('Helvetica-Bold').fontSize(14).text(`Total Amount: $${total.toFixed(2)}`);

    doc.end();

    stream.on('finish', () => res.download(filePath));
});


//Checkout: Create Order & Items
app.post("/checkout", checkAuthenticated, (req, res) => {
    const cart = req.session.cart || [];
    const userId = req.session.user.id;

    if (cart.length === 0) {
        req.flash("error", "Your cart is empty.");
        return res.redirect("/cart");
    }

    const ids = cart.map(item => item.id);

    // Get product info from DB
    connection.query("SELECT * FROM products WHERE id IN (?)", [ids], (err, products) => {
        if (err) throw err;

        // Check stock
        for (let item of cart) {
            const p = products.find(prod => prod.id === item.id);
            if (!p || p.quantity < item.quantity) {
                req.flash("error", `Not enough stock for ${p ? p.productName : 'product'}.`);
                return res.redirect("/cart");
            }
        }

        // Calculate order total
        let total = 0;
        cart.forEach(item => total += item.price * item.quantity);

        // 1. Insert into orders table
        const orderSql = `
            INSERT INTO orders (user_id, total_price, order_date)
            VALUES (?, ?, NOW())
        `;

        connection.query(orderSql, [userId, total], (err, orderResult) => {
            if (err) throw err;

            const orderId = orderResult.insertId;

            // 2. Insert into order_items for each product
            const itemSql = `
                INSERT INTO order_items (order_id, product_id, productName, quantity, price, image)
                VALUES (?, ?, ?, ?, ?, ?)
            `;

            const itemPromises = cart.map(item => {
                return new Promise((resolve, reject) => {
                    connection.query(
                        itemSql,
                        [orderId, item.id, item.productName, item.quantity, item.price, item.image],
                        (err) => err ? reject(err) : resolve()
                    );
                });
            });

            // 3. Deduct stock
            const stockPromises = cart.map(item => {
                return new Promise((resolve, reject) => {
                    connection.query(
                        "UPDATE products SET quantity = quantity - ? WHERE id = ?",
                        [item.quantity, item.id],
                        (err) => err ? reject(err) : resolve()
                    );
                });
            });

            // Wait for all DB operations
            Promise.all([...itemPromises, ...stockPromises])
                .then(() => {
                    req.session.invoiceCart = cart; 
                    req.session.cart = []; 
                    res.redirect("/invoice");
                })
                .catch(err => {
                    console.error(err);
                    req.flash("error", "Error saving order.");
                    res.redirect("/cart");
                });
        });
    });
});


// Purchase History
app.get('/purchaseHistory', checkAuthenticated, (req, res) => {
    const userId = req.session.user.id;

    const sql = `
        SELECT 
            order_id AS id,
            total_price,
            order_date,
            (SELECT COUNT(*) FROM order_items WHERE order_items.order_id = orders.order_id) AS item_count
        FROM orders
        WHERE user_id = ?
        ORDER BY order_date DESC
    `;

    connection.query(sql, [userId], (err, results) => {
        if (err) {
            console.error(err);
            return res.send('Error fetching purchase history');
        }

        // Format date to YYYY-MM-DD for display
        const orders = results.map(order => ({
            ...order,
            order_date: order.order_date.toISOString().slice(0, 10)
        }));

        res.render('purchaseHistory', { orders, user: req.session.user });
    });
});

// Purchase History: Order Details
app.get('/purchaseHistory/:orderId', checkAuthenticated, (req, res) => {
    const orderId = req.params.orderId;

    const sql = `
        SELECT productName, quantity, price, image
        FROM order_items
        WHERE order_id = ?
    `;

    connection.query(sql, [orderId], (err, results) => {
        if (err) {
            console.error(err);
            return res.send('Error fetching order details');
        }

        res.render('purchaseHistoryDetails', {
            items: results,
            orderId, // pass orderId so you can show in template
            user: req.session.user
        });
    });
});

// ------------------------- Server -------------------------
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
