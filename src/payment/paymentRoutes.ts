import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { paymentController } from "./paymentController";
import verifyJwt from "../middleware/verifyJwt";

const paymentRouter = Router();

// Create Razorpay order (requires authentication)
paymentRouter.post(
    "/payment/create-order",
    verifyJwt,
    asyncHandler(paymentController.createPaymentOrder)
);

// Verify payment (requires authentication)
paymentRouter.post(
    "/payment/verify",
    verifyJwt,
    asyncHandler(paymentController.verifyPayment)
);

// Webhook endpoint (no authentication, but signature verification)
paymentRouter.post(
    "/payment/webhook",
    asyncHandler(paymentController.handleWebhook)
);

export { paymentRouter };
