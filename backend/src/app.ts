import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { connectDatabase } from './database';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { createRoutes } from './routes';
import { SocketHandlers } from './sockets/socketHandlers';

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
const corsOrigin = process.env['CORS_ORIGIN'] || true;
app.use(cors({
  origin: corsOrigin,
  credentials: true,
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Function to set up API routes with socket handlers
// This must be called before 404 and error handlers are registered
export const setupRoutes = (socketHandlers: SocketHandlers): void => {
  app.use('/api', createRoutes(socketHandlers));

  // Register 404 and error handlers AFTER routes are set up
  app.use(notFoundHandler);
  app.use(errorHandler);
};

// Initialize database connection
export const initializeApp = async (): Promise<void> => {
  try {
    await connectDatabase();
    console.log('Application initialized successfully');
  } catch (error) {
    console.error('Failed to initialize application:', error);
    throw error;
  }
};

export default app;
