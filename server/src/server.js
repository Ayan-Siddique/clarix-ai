// server/src/server.js

import http from "http";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import logger from "./utils/logger.js";

const server = http.createServer(app);



let isShuttingDown = false;

const gracefulShutdown = (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info(`${signal} received. Starting graceful shutdown…`);

  // Stop accepting new HTTP connections
  server.close(async (err) => {
    if (err) {
      logger.error("Error closing HTTP server:", err);
      process.exit(1);
    }

    try {
      // Close Mongoose connection so no queries hang
      const mongoose = await import("mongoose");
      await mongoose.default.connection.close(false);
      logger.info("MongoDB connection closed.");
      logger.info("Graceful shutdown complete. Exiting.");
      process.exit(0);
    } catch (dbErr) {
      logger.error("Error closing MongoDB connection:", dbErr);
      process.exit(1);
    }
  });

  // Force-kill after 10 seconds if requests haven't finished
  setTimeout(() => {
    logger.error("Graceful shutdown timed out after 10s. Forcing exit.");
    process.exit(1);
  }, 10_000).unref(); // .unref() so the timer doesn't prevent the normal exit path
};



process.on("unhandledRejection", (reason) => {
  logger.error("UNHANDLED REJECTION — shutting down:", reason);
  gracefulShutdown("unhandledRejection");
});

process.on("uncaughtException", (err) => {
  logger.error("UNCAUGHT EXCEPTION — shutting down:", err);
  gracefulShutdown("uncaughtException");
});

// ─── OS signal handlers ───────────────────────────────────────────────────────
process.on("SIGTERM", () => gracefulShutdown("SIGTERM")); // process managers, Docker, cloud platforms
process.on("SIGINT",  () => gracefulShutdown("SIGINT"));  // Ctrl+C in terminal

// ─── Boot ─────────────────────────────────────────────────────────────────────
const start = async () => {
  try {
    await connectDB();

    server.listen(env.port, () => {
      logger.info(`Clarix AI server running on port ${env.port} [${env.nodeEnv}]`);
    });
  } catch (err) {
    logger.error("Failed to start server:", err);
    process.exit(1);
  }
};

start();