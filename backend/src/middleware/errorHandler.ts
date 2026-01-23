import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

export const errorHandler = (
  error: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Log error for debugging
  console.error('Error:', error);

  // Database errors
  if (error.message.includes('database') || error.message.includes('prisma')) {
    res.status(503).json({
      error: 'Database unavailable',
      message: 'Please try again later',
    });
    return;
  }

  // Validation errors
  if (error.message.includes('Validation') || error.message.includes('required')) {
    res.status(400).json({
      error: error.message,
    });
    return;
  }

  // Business logic errors
  if (error.message.includes('ALREADY_VOTED')) {
    res.status(409).json({
      error: 'Already voted',
    });
    return;
  }

  if (error.message.includes('Cannot create new poll')) {
    res.status(409).json({
      error: error.message,
    });
    return;
  }

  if (error.message.includes('not found') || error.message.includes('not active') || error.message.includes('ended')) {
    res.status(400).json({
      error: error.message,
    });
    return;
  }

  // Default error
  const statusCode = error.statusCode || 500;
  const message = error.isOperational ? error.message : 'Internal server error';

  res.status(statusCode).json({
    error: message,
    ...(process.env['NODE_ENV'] === 'development' && { stack: error.stack }),
  });
};

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
  });
};
