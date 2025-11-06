import dotEnv from "dotenv"
import path from "path"

// Load .env file explicitly from the root directory
const envPath = path.resolve(process.cwd(), ".env");
dotEnv.config({ path: envPath });

// Debug: Check if Razorpay keys are loaded (don't log the actual values for security)
console.log("Environment variables check:");
console.log("RAZORPAY_TEST_KEY exists:", !!process.env.RAZORPAY_TEST_KEY);
console.log("RAZORPAY_TEST_SECRET exists:", !!process.env.RAZORPAY_TEST_SECRET);
console.log("PORT:", process.env.PORT || "not set");

import { app } from "./config"

app.listen(process.env.PORT || 4001, ()=>{
    console.log(`app running on port ${process.env.PORT || 4001}`)
})