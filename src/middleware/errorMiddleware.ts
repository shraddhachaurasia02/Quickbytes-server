import { NextFunction, Request, Response } from "express";
import { APIResponse } from "../utils/responseHandeler";
import { APIError } from "../utils/errorHandler";

export function errorMiddleware(
    error: any,
    _: Request,
    res: Response,
    next: NextFunction
) {
    console.error("Error middleware caught:", error);
    
    // If it's an APIError, use its status and message
    if (error instanceof APIError || (error.status && error.message)) {
        return res.status(error.status || 500).json(
            APIResponse(error.message, error.status || 500, error.stack || null, false)
        );
    }
    
    // Handle regular Error objects
    if (error instanceof Error) {
        return res.status(500).json(
            APIResponse(error.message || "Internal server error", 500, process.env.NODE_ENV === "development" ? error.stack : null, false)
        );
    }
    
    // Fallback for unknown errors
    return res.status(520).json(
        APIResponse("Unknown error occurred", 520, process.env.NODE_ENV === "development" ? JSON.stringify(error) : null, false)
    );
}
