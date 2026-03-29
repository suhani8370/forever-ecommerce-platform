import nodemailer from 'nodemailer';
import twilio from 'twilio';
import dotenv from 'dotenv';
dotenv.config();

// Initialize Twilio Client (only if credentials exist and are not placeholders)
const twilioClient = (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && !process.env.TWILIO_ACCOUNT_SID.includes('your_')) 
    ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN) 
    : null;

/**
 * Format phone number for Twilio (E.164 format)
 * If 10 digits and no prefix, prepend +91 (India)
 */
const formatPhoneNumber = (phone) => {
    if (!phone) return phone;
    let cleanPhone = phone.toString().replace(/\D/g, ''); // Remove non-digits
    if (cleanPhone.length === 10 && !phone.toString().startsWith('+')) {
        return `+91${cleanPhone}`;
    }
    return phone.toString().startsWith('+') ? phone : `+${cleanPhone}`;
};

/**
 * Send an email notification for a new order.
 * @param {Object} order - The order details.
 */
export const sendOrderEmail = async (order) => {
    try {
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: process.env.SMTP_PORT,
            secure: false, // true for 465, false for other ports
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });

        const itemsHtml = order.items.map(item => `
            <li>${item.name} (${item.size}) x ${item.quantity} - ${item.price}</li>
        `).join('');

        const mailOptions = {
            from: process.env.EMAIL_FROM,
            to: order.address.email,
            subject: `Order Confirmation - #${order.id || 'N/A'}`,
            html: `
                <h1>Thank you for your order!</h1>
                <p>Hello ${order.address.firstName},</p>
                <p>Your order has been successfully placed. Here are the details:</p>
                <ul>
                    ${itemsHtml}
                </ul>
                <p><strong>Total Amount:</strong> ${order.amount}</p>
                <p><strong>Delivery Address:</strong> ${order.address.street}, ${order.address.city}, ${order.address.state} - ${order.address.zipcode}</p>
                <p>We will notify you once your order is shipped.</p>
                <p>Best Regards,<br/>Forever Team</p>
            `,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log("Email successfully sent: %s", info.messageId);
        return true;
    } catch (error) {
        console.error("CRITICAL: Error sending email:", error.message);
        return false;
    }
};

/**
 * Send an SMS notification for a new order.
 * @param {Object} order - The order details.
 */
export const sendOrderSMS = async (order) => {
    console.log("Attempting to send order SMS to:", order.address?.phone);
    try {
        const message = `Hello ${order.address.firstName}, your Forever order of ${order.amount} has been placed successfully!`;
        const toPhone = formatPhoneNumber(order.address.phone);
        
        if (twilioClient) {
            console.log(`Sending REAL SMS via Twilio from ${process.env.TWILIO_PHONE_NUMBER} to ${toPhone}`);
            await twilioClient.messages.create({
                body: message,
                from: process.env.TWILIO_PHONE_NUMBER,
                to: toPhone
            });
            console.log("Real SMS sent via Twilio to:", toPhone);
        } else {
            // MOCK SMS SENDING
            console.log("------------- MOCK SMS (Twilio Not Configured) -------------");
            console.log(`To: ${toPhone}`);
            console.log(`Message: ${message}`);
            console.log("-------------------------------------------------------------");
        }

        return true;
    } catch (error) {
        console.error("CRITICAL: Twilio Error Code:", error.code);
        console.error("Twilio Error Message:", error.message);
        return false;
    }
};

/**
 * Send an email notification for order status update.
 * @param {Object} order - The order details.
 * @param {string} status - The new status.
 */
export const sendOrderStatusEmail = async (order, status) => {
    console.log(`Attempting to send status update (${status}) email to:`, order.address?.email);
    try {
        if (!process.env.SMTP_USER || process.env.SMTP_USER.includes('your_email')) {
            return false;
        }

        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: process.env.SMTP_PORT,
            secure: false,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });

        const mailOptions = {
            from: process.env.EMAIL_FROM,
            to: order.address.email,
            subject: status === 'Cancelled' ? `Order Cancelled - #${order.id || 'N/A'}` : `Order Status Updated - #${order.id || 'N/A'}`,
            html: `
                <h1>Order ${status === 'Cancelled' ? 'Cancelled' : 'Update'}!</h1>
                <p>Hello ${order.address.firstName},</p>
                <p>The status of your order <strong>#${order.id || 'N/A'}</strong> has been updated to: <strong style="color: #f97316;">${status}</strong>.</p>
                ${status === 'Cancelled' ? '<p>Your order has been successfully cancelled. If you have already paid, your refund will be processed soon.</p>' : '<p>You can track your order directly on our website.</p>'}
                <p>Thank you for shopping with Forever!</p>
                <p>Best Regards,<br/>Forever Team</p>
            `,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log("Status update email sent: %s", info.messageId);
        return true;
    } catch (error) {
        console.error("Error sending status update email:", error.message);
        return false;
    }
};
