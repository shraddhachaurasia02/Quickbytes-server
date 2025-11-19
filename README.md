# Quickbytes-server

QuickBytes-Server is a Node.js + TypeScript backend powering the QuickBytes food-ordering system.
It exposes secure REST APIs for authentication, menu handling, order management, and Razorpay payment processing.

The server uses Express 4, MongoDB/Mongoose, JWT auth, bcrypt, and Razorpay’s Node SDK for signature-verified transactions.
It follows a clean architecture with controllers, models, utilities, and centralized error handling.
