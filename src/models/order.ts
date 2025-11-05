import mongoose from "mongoose";
const orderSchema = new mongoose.Schema({
    order: [
        {
            menuId: {
                type: String,
                required: true,
            },
            quantity: {
                type: Number,
                required: true,
            },
        },
    ],
    status: {
        type: String,
        required: true,
    },
    userId: {
        type: String,
        required: true,
    },
    otp: {
        type: Number,
        required: true,
    },
    // Razorpay payment fields
    paymentId: {
        type: String,
        default: null,
    },
    razorpayOrderId: {
        type: String,
        default: null,
    },
    paymentStatus: {
        type: String,
        default: null,
    },
    amount: {
        type: Number,
        default: 0,
    },
});
const Order = mongoose.model("Order", orderSchema);

export default Order;
