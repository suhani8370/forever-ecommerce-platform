# Forever Full-Stack E-commerce Platform

A professional, high-performance e-commerce solution with integrated real-world communications and a streamlined checkout experience.

## 🚀 Project Overview
This project is a comprehensive full-stack e-commerce platform designed for modern retail. It features a stunning, responsive UI, a powerful Admin Dashboard, and a robust backend migrated to **SQLite** for zero-dependency deployment and maximum reliability.

## ✨ Key Features

### 🛒 Seamless Shopping Experience
*   **Instant "BUY NOW"**: One-click purchase flow directly from product and cart pages.
*   **Unified Checkout**: A reusable, professional checkout component that handles all payment methods (COD, Stripe, Razorpay).
*   **Real-time Tracking**: Customers can track their order status (Packing, Shipped, Delivered) directly from their account.

### 🔔 Automated Notifications
*   **Email Confirmations**: Automated, professional emails sent via Gmail SMTP for order placement, shipping updates, and cancellations.
*   **SMS Alerts**: Instant real-world SMS notifications powered by Twilio, ensuring customers are always informed.

### 🛡️ Secure & Scalable Backend
*   **SQLite Migration**: Fully portable database (`database.sqlite`) requiring no external setup.
*   **JWT Authentication**: Secure user login and protected API routes.
*   **Admin Panel**: Centralized control for managing products, categories, and full order lifecycles.

### 💰 Localized for India
*   **Currency**: Standardized on **INR (₹)** across the entire platform.
*   **Delivery**: Configured with a flat **₹50** delivery fee.
*   **Address Validation**: Optimized for Indian addresses and phone number formatting (+91).

## 🛠️ Tech Stack

*   **Frontend & Admin**: React.js, Tailwind CSS, Axios, React-Router-Dom.
*   **Backend**: Node.js, Express.js.
*   **Database**: SQLite3 (Zero-setup required).
*   **Integration Services**: 
    *   **Gmail SMTP**: For automated emails.
    *   **Twilio SDK**: For real-time SMS.
    *   **Cloudinary**: For high-performance image hosting.
    *   **Stripe/Razorpay**: For secure global and local payments.

## 🚀 Getting Started

### Prerequisites
*   Node.js installed on your machine.
*   Basic understanding of `.env` configuration.

### Setup Instructions

1.  **Clone the Repository** and navigate to the project root.
2.  **Backend Setup**:
    ```bash
    cd backend
    npm install
    npm run server
    ```
    *Ensure your `.env` contains your SMTP and Twilio credentials.*
3.  **Storefront Setup**:
    ```bash
    cd frontend
    npm install
    npm run dev
    ```
4.  **Admin Dashboard**:
    ```bash
    cd admin
    npm install
    npm run dev
    ```

## 📝 Contact & Support
**Our Store:** G07 new BUS PORT, Palanpur, Banaskantha, Gujarat, India  
**Email:** [alkakhatri9035@gmail.com](mailto:alkakhatri9035@gmail.com)  
**Phone:** +1-260-377-3608

---
© 2024 Forever Full-Stack Team. All Rights Reserved.
