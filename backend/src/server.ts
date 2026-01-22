import 'dotenv/config';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app, { initializeApp, setupRoutes } from './app';
import { disconnectDatabase } from './database';
import { SocketHandlers, ServerToClientEvents, ClientToServerEvents, SocketData } from './sockets/socketHandlers';
import { PollService } from './services/pollService';
import { VoteService } from './services/voteService';
import { SessionService } from './services/sessionService';
import { PollRepository } from './repositories/pollRepository';
import { VoteRepository } from './repositories/voteRepository';
import { PollParticipantRepository } from './repositories/pollParticipantRepository';
import { StudentSessionRepository } from './repositories/studentSessionRepository';

const PORT = process.env['PORT'] || 3001;

// Create HTTP server
const server = createServer(app);

// Create Socket.IO server
const corsOrigin = process.env['SOCKET_CORS_ORIGIN'] || true;
const io = new SocketIOServer<ClientToServerEvents, ServerToClientEvents, {}, SocketData>(server, {
  cors: {
    origin: corsOrigin,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Initialize services and repositories
const pollRepository = new PollRepository();
const voteRepository = new VoteRepository();
const participantRepository = new PollParticipantRepository();
const sessionRepository = new StudentSessionRepository();

const pollService = new PollService(pollRepository, voteRepository, participantRepository, sessionRepository);
const voteService = new VoteService(voteRepository, pollRepository, participantRepository, sessionRepository);
const sessionService = new SessionService(sessionRepository);

// Initialize socket handlers
const socketHandlers = new SocketHandlers(io, pollService, voteService, sessionService);

// Set up routes with socket handlers
setupRoutes(socketHandlers);

// Handle socket connections
io.on('connection', (socket) => {
  socketHandlers.handleConnection(socket);
});

// Recovery and startup logic
const startServer = async (): Promise<void> => {
  try {
    // Initialize app (connect to database)
    await initializeApp();

    // Recover any active polls
    const activePolls = await pollService.recoverActivePolls();
    console.log(`Recovered ${activePolls.length} active polls`);

    // Set up timers for recovered polls
    for (const poll of activePolls) {
      await socketHandlers.emitPollStarted(poll.id);
    }

    // Start server
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Socket.IO server ready`);
      console.log(`CORS origin: ${corsOrigin}`);
    });

    // Graceful shutdown
    const gracefulShutdown = async (signal: string): Promise<void> => {
      console.log(`\nReceived ${signal}, shutting down gracefully...`);
      
      // Clean up socket timers
      socketHandlers.cleanup();
      
      // Close server
      server.close(async () => {
        console.log('HTTP server closed');
        
        // Disconnect from database
        try {
          await disconnectDatabase();
          console.log('Database disconnected');
          process.exit(0);
        } catch (error) {
          console.error('Error disconnecting from database:', error);
          process.exit(1);
        }
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        console.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    // Handle shutdown signals
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the server
startServer().catch((error) => {
  console.error('Failed to start application:', error);
  process.exit(1);
});
