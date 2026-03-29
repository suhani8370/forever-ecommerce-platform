import { getDB } from "../config/sqlite.js";
import Stripe from 'stripe'
import razorpay from 'razorpay'
import { sendOrderEmail, sendOrderSMS, sendOrderStatusEmail } from "../utils/notificationService.js";

// global variables
const currency = 'inr'
const deliveryCharge = 50

// gateway initialize
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

const razorpayInstance = new razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
})

// Placing orders using COD Method
const placeOrder = async (req, res) => {

    try {
        const db = getDB();
        const { userId, items, amount, address } = req.body;

        const date = Date.now();
        const result = await db.run(
            'INSERT INTO orders (userId, items, amount, address, paymentMethod, payment, date) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [userId, JSON.stringify(items), amount, JSON.stringify(address), "COD", 0, date]
        );

        await db.run('UPDATE users SET cartData = ? WHERE id = ?', ['{}', userId]);

        // Send Notifications
        const newOrder = { id: result.lastID, items, amount, address };
        await sendOrderEmail(newOrder);
        await sendOrderSMS(newOrder);

        res.json({ success: true, message: "Order Placed" })


    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }

}

// Placing orders using Stripe Method
const placeOrderStripe = async (req, res) => {
    try {
        const db = getDB();
        const { userId, items, amount, address } = req.body
        const { origin } = req.headers;

        const date = Date.now();
        const result = await db.run(
            'INSERT INTO orders (userId, items, amount, address, paymentMethod, payment, date) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [userId, JSON.stringify(items), amount, JSON.stringify(address), "Stripe", 0, date]
        );

        const newOrderId = result.lastID;

        const line_items = items.map((item) => ({
            price_data: {
                currency: currency,
                product_data: {
                    name: item.name
                },
                unit_amount: item.price * 100
            },
            quantity: item.quantity
        }))

        line_items.push({
            price_data: {
                currency: currency,
                product_data: {
                    name: 'Delivery Charges'
                },
                unit_amount: deliveryCharge * 100
            },
            quantity: 1
        })

        const session = await stripe.checkout.sessions.create({
            success_url: `${origin}/verify?success=true&orderId=${newOrderId}`,
            cancel_url: `${origin}/verify?success=false&orderId=${newOrderId}`,
            line_items,
            mode: 'payment',
        })

        res.json({ success: true, session_url: session.url });

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// Verify Stripe 
const verifyStripe = async (req, res) => {

    const { orderId, success, userId } = req.body
    const db = getDB();

    try {
        if (success === "true") {
            await db.run('UPDATE orders SET payment = ? WHERE id = ?', [1, orderId]);
            await db.run('UPDATE users SET cartData = ? WHERE id = ?', ['{}', userId]);

            // Fetch order info to send notifications
            const order = await db.get('SELECT * FROM orders WHERE id = ?', [orderId]);
            if (order) {
                const formattedOrder = {
                    ...order,
                    items: JSON.parse(order.items),
                    address: JSON.parse(order.address)
                };
                sendOrderEmail(formattedOrder);
                sendOrderSMS(formattedOrder);
            }

            res.json({ success: true });
        } else {
            await db.run('DELETE FROM orders WHERE id = ?', [orderId]);
            res.json({ success: false })
        }

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }

}

// Placing orders using Razorpay Method
const placeOrderRazorpay = async (req, res) => {
    try {
        const db = getDB();
        const { userId, items, amount, address } = req.body

        const date = Date.now();
        const result = await db.run(
            'INSERT INTO orders (userId, items, amount, address, paymentMethod, payment, date) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [userId, JSON.stringify(items), amount, JSON.stringify(address), "Razorpay", 0, date]
        );

        const newOrderId = result.lastID;

        const options = {
            amount: amount * 100,
            currency: currency.toUpperCase(),
            receipt: newOrderId.toString()
        }

        await razorpayInstance.orders.create(options, (error, order) => {
            if (error) {
                console.log(error)
                return res.json({ success: false, message: error })
            }
            res.json({ success: true, order })
        })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

const verifyRazorpay = async (req, res) => {
    try {
        const db = getDB();
        const { userId, razorpay_order_id } = req.body

        const orderInfo = await razorpayInstance.orders.fetch(razorpay_order_id)
        if (orderInfo.status === 'paid') {
            await db.run('UPDATE orders SET payment = ? WHERE id = ?', [1, orderInfo.receipt]);
            await db.run('UPDATE users SET cartData = ? WHERE id = ?', ['{}', userId]);

            // Fetch order info to send notifications
            const order = await db.get('SELECT * FROM orders WHERE id = ?', [orderInfo.receipt]);
            if (order) {
                const formattedOrder = {
                    ...order,
                    items: JSON.parse(order.items),
                    address: JSON.parse(order.address)
                };
                await sendOrderEmail(formattedOrder);
                await sendOrderSMS(formattedOrder);
            }

            res.json({ success: true, message: "Payment Successful" })
        } else {
            res.json({ success: false, message: 'Payment Failed' });
        }

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}


// All Orders data for Admin Panel
const allOrders = async (req, res) => {

    try {
        const db = getDB();
        const orders = await db.all('SELECT * FROM orders');

        const formattedOrders = orders.map(order => ({
            ...order,
            _id: order.id.toString(),
            items: JSON.parse(order.items),
            address: JSON.parse(order.address),
            payment: order.payment === 1
        }));

        res.json({ success: true, orders: formattedOrders })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }

}

// User Order Data For Forntend
const userOrders = async (req, res) => {
    try {
        const db = getDB();
        const { userId } = req.body

        const orders = await db.all('SELECT * FROM orders WHERE userId = ?', [userId]);

        const formattedOrders = orders.map(order => ({
            ...order,
            _id: order.id.toString(),
            items: JSON.parse(order.items),
            address: JSON.parse(order.address),
            payment: order.payment === 1
        }));

        res.json({ success: true, orders: formattedOrders })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// update order status from Admin Panel
const updateStatus = async (req, res) => {
    try {
        const db = getDB();
        const { orderId, status } = req.body
        console.log("UPDATING STATUS:", { orderId, status });

        await db.run('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);

        // Fetch order info to send status update notification
        const order = await db.get('SELECT * FROM orders WHERE id = ?', [Number(orderId)]);
        if (order) {
            const formattedOrder = {
                ...order,
                items: JSON.parse(order.items),
                address: JSON.parse(order.address)
            };
            await sendOrderStatusEmail(formattedOrder, status);
        } else {
            console.log("NOTIFICATION ERROR: Order not found for ID:", orderId);
        }

        res.json({ success: true, message: 'Status Updated' })

    } catch (error) {
        console.log("CRITICAL ERROR IN updateStatus:", error.message);
        res.json({ success: false, message: error.message })
    }
}

// Cancel order from User Side
const cancelOrder = async (req, res) => {
    try {
        const db = getDB();
        const { userId, orderId } = req.body
        console.log("CANCELLING ORDER:", { orderId, userId });

        const order = await db.get('SELECT * FROM orders WHERE id = ?', [Number(orderId)]);

        if (!order) {
            console.log("CANCEL ERROR: Order not found for ID:", orderId);
            return res.json({ success: false, message: 'Order not found' });
        }

        // Use Robust String Comparison for IDs
        if (String(order.userId) !== String(userId)) {
            console.log("CANCEL ERROR: Unauthorized. Order Owner:", order.userId, "Request User:", userId);
            return res.json({ success: false, message: 'Unauthorized' });
        }

        // Only allow cancellation if not already Shipped/Delivered
        const restrictedStatuses = ['Shipped', 'Out for delivery', 'Delivered'];
        if (restrictedStatuses.includes(order.status)) {
            return res.json({ success: false, message: `Cannot cancel order already ${order.status}` });
        }

        await db.run('UPDATE orders SET status = ? WHERE id = ?', ['Cancelled', orderId]);
        console.log("ORDER CANCELLED IN DB:", orderId);

        // Send Cancellation Notification
        const formattedOrder = {
            ...order,
            items: JSON.parse(order.items),
            address: JSON.parse(order.address)
        };
        await sendOrderStatusEmail(formattedOrder, 'Cancelled');

        res.json({ success: true, message: 'Order Cancelled' })

    } catch (error) {
        console.log("CRITICAL ERROR IN cancelOrder:", error.message);
        res.json({ success: false, message: error.message })
    }
}

export { verifyRazorpay, verifyStripe, placeOrder, placeOrderStripe, placeOrderRazorpay, allOrders, userOrders, updateStatus, cancelOrder }