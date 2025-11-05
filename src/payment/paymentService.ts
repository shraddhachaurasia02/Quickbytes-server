import Razorpay from "razorpay";
import crypto from "crypto";
import { APIError } from "../utils/errorHandler";

// Get Razorpay instance (lazy initialization)
function getRazorpayInstance() {
    const keyId = process.env.RAZORPAY_TEST_KEY;
    const keySecret = process.env.RAZORPAY_TEST_SECRET;
    
    if (!keyId || !keySecret) {
        throw new APIError(
            "Razorpay credentials not found. Please set RAZORPAY_TEST_KEY and RAZORPAY_TEST_SECRET in your .env file",
            500
        );
    }
    
    return new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
    });
}

export interface CreateOrderParams {
    amount: number; // Amount in paise (smallest currency unit)
    currency?: string;
    receipt?: string;
    notes?: Record<string, string>;
}

export interface VerifyPaymentParams {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
}

class PaymentService {
    /**
     * Create a Razorpay order
     */
    async createOrder(params: CreateOrderParams) {
        try {
            const razorpay = getRazorpayInstance();
            const options = {
                amount: params.amount * 100, // Convert to paise
                currency: params.currency || "INR",
                receipt: params.receipt || `receipt_${Date.now()}`,
                notes: params.notes || {},
            };

            const order = await razorpay.orders.create(options);
            return order;
        } catch (error: any) {
            // If it's already an APIError, rethrow it
            if (error instanceof APIError) {
                throw error;
            }
            // Otherwise, wrap it in an APIError
            throw new APIError(`Failed to create Razorpay order: ${error.message}`, 500);
        }
    }

    /**
     * Verify Razorpay payment signature
     */
    verifyPayment(params: VerifyPaymentParams): boolean {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = params;
        const secret = process.env.RAZORPAY_TEST_SECRET || "";

        // Generate the expected signature
        const generatedSignature = crypto
            .createHmac("sha256", secret)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex");

        // Compare signatures
        const isSignatureValid = generatedSignature === razorpay_signature;
        return isSignatureValid;
    }

    /**
     * Fetch payment details from Razorpay
     */
    async getPaymentDetails(paymentId: string) {
        try {
            const razorpay = getRazorpayInstance();
            const payment = await razorpay.payments.fetch(paymentId);
            return payment;
        } catch (error: any) {
            if (error instanceof APIError) {
                throw error;
            }
            throw new APIError(`Failed to fetch payment details: ${error.message}`, 500);
        }
    }

    /**
     * Fetch order details from Razorpay
     */
    async getOrderDetails(orderId: string) {
        try {
            const razorpay = getRazorpayInstance();
            const order = await razorpay.orders.fetch(orderId);
            return order;
        } catch (error: any) {
            if (error instanceof APIError) {
                throw error;
            }
            throw new APIError(`Failed to fetch order details: ${error.message}`, 500);
        }
    }
}

export const paymentService = new PaymentService();
