import { Request, Response, NextFunction } from "express";
import { paymentService } from "./paymentService";
import { APIResponse } from "../utils/responseHandeler";
import { APIError } from "../utils/errorHandler";
import Order from "../models/order";
import crypto from "crypto";

/**
 * Create a Razorpay order
 */
async function createPaymentOrder(req: any, res: Response, next: NextFunction) {
    try {
        console.log("createPaymentOrder called with body:", req.body);
        console.log("User from JWT:", req.user);
        
        const { amount, orderId } = req.body;
        
        // Extract user ID from decoded token (token structure: { _id: "..." })
        const userId = req.user?._id || req.user || null;

        if (!amount || amount <= 0) {
            throw new APIError("Invalid amount", 400);
        }

        // Check if Razorpay key is available
        if (!process.env.RAZORPAY_TEST_KEY) {
            console.error("RAZORPAY_TEST_KEY not found in environment variables");
            throw new APIError("Razorpay configuration error: RAZORPAY_TEST_KEY not found", 500);
        }

        if (!process.env.RAZORPAY_TEST_SECRET) {
            console.error("RAZORPAY_TEST_SECRET not found in environment variables");
            throw new APIError("Razorpay configuration error: RAZORPAY_TEST_SECRET not found", 500);
        }

        console.log("Creating Razorpay order with amount:", amount, "orderId:", orderId);

        // Create Razorpay order
        const razorpayOrder = await paymentService.createOrder({
            amount: amount,
            currency: "INR",
            receipt: `receipt_${orderId || Date.now()}`,
            notes: {
                orderId: orderId || "",
                userId: userId || "",
            },
        });

        console.log("Razorpay order created successfully:", razorpayOrder.id);

        res.json(
            APIResponse(
                "Razorpay order created successfully",
                200,
                {
                    orderId: razorpayOrder.id,
                    amount: razorpayOrder.amount,
                    currency: razorpayOrder.currency,
                    key: process.env.RAZORPAY_TEST_KEY,
                },
                true
            )
        ).status(200);
    } catch (error: any) {
        console.error("Error in createPaymentOrder - Full error:", error);
        console.error("Error stack:", error.stack);
        console.error("Error message:", error.message);
        // Convert regular errors to APIError if needed
        if (!(error instanceof APIError)) {
            return next(new APIError(error.message || "Failed to create payment order", 500));
        }
        next(error);
    }
}

/**
 * Verify Razorpay payment and update order
 */
async function verifyPayment(req: any, res: Response, next: NextFunction) {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            throw new APIError("Missing payment verification parameters", 400);
        }

        // Verify payment signature
        const isSignatureValid = paymentService.verifyPayment({
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
        });

        if (!isSignatureValid) {
            throw new APIError("Payment verification failed", 400);
        }

        // Fetch payment details from Razorpay
        const paymentDetails = await paymentService.getPaymentDetails(razorpay_payment_id);

        // Update order in database if orderId is provided
        if (orderId) {
            const order = await Order.findById(orderId);
            if (order) {
                // Automatically set status to "verified" if payment is captured
                // This eliminates the need for admin to manually verify
                order.status = paymentDetails.status === "captured" ? "verified" : order.status;
                order.paymentId = razorpay_payment_id;
                order.razorpayOrderId = razorpay_order_id;
                order.paymentStatus = paymentDetails.status;
                await order.save();
                
                // Return the updated order in response
                const updatedOrder = await Order.findById(orderId)
                    .populate({
                        path: "order.menuId",
                        model: "MenuItem",
                    })
                    .populate({
                        path: "userId",
                        model: "user",
                    })
                    .exec();
                    
                return res.json(
                    APIResponse(
                        "Payment verified successfully",
                        200,
                        {
                            paymentId: razorpay_payment_id,
                            orderId: razorpay_order_id,
                            status: paymentDetails.status,
                            order: updatedOrder,
                        },
                        true
                    )
                ).status(200);
            }
        }

        // If orderId was not provided or order not found, still return success
        res.json(
            APIResponse(
                "Payment verified successfully",
                200,
                {
                    paymentId: razorpay_payment_id,
                    orderId: razorpay_order_id,
                    status: paymentDetails.status,
                },
                true
            )
        ).status(200);
    } catch (error: any) {
        next(error);
    }
}

/**
 * Handle Razorpay webhook (optional, for server-to-server notifications)
 */
async function handleWebhook(req: Request, res: Response, next: NextFunction) {
    try {
        const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "";
        const signature = req.headers["x-razorpay-signature"] as string;

        if (!signature) {
            throw new APIError("Missing webhook signature", 400);
        }

        // Verify webhook signature
        const generatedSignature = crypto
            .createHmac("sha256", webhookSecret)
            .update(JSON.stringify(req.body))
            .digest("hex");

        if (generatedSignature !== signature) {
            throw new APIError("Invalid webhook signature", 400);
        }

        const event = req.body.event;
        const payment = req.body.payload.payment?.entity;

        // Handle different webhook events
        if (event === "payment.captured" && payment) {
            // Update order status based on payment
            const order = await Order.findOne({ paymentId: payment.id });
            if (order) {
                order.status = "verified";
                order.paymentStatus = payment.status;
                await order.save();
            }
        }

        res.json(APIResponse("Webhook processed", 200, {}, true)).status(200);
    } catch (error: any) {
        next(error);
    }
}

export const paymentController = {
    createPaymentOrder,
    verifyPayment,
    handleWebhook,
};
