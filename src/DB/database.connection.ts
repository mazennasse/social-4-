import mongoose from "mongoose";
import type { Application } from "express";
import { DB_URI } from "../config";
import { cahceservice } from "../common/service/cahce";

export const startserver = async (app: Application, port: number) => {
    try {
        await mongoose.connect(DB_URI, {
            serverSelectionTimeoutMS: 30000
        });
        console.log("MongoDB connected");

        await cahceservice.connect();

        app.listen(port, () => {
            console.log(`Server running on port ${port}`);
        });
    } catch (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
    }
};