import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { eventBus } from './shared/eventBus.js';
import { createAuditConsumer } from './modules/audit/consumer.js';
import { writeAuditRecord } from './modules/audit/repository.js';
// Each module exposes only its router (its public interface).
import { router as identity } from './modules/identity/index.js';
import { router as trips } from './modules/trips/index.js';
import { router as reservations } from './modules/reservations/index.js';
import { router as notifications } from './modules/notifications/index.js';
import { requireAuth, requireAdmin } from './middleware/auth.js';
import { metrics } from './shared/logger.js';
import { router as moderation } from './modules/moderation/index.js';
import { registerDriverCancellationConsumer, DriverCancellationStats } from './modules/trips/driverCancellationStats.js';

export const driverCancellationStats = new DriverCancellationStats();
registerDriverCancellationConsumer(eventBus, driverCancellationStats);

const auditConsumer = createAuditConsumer(writeAuditRecord);
eventBus.subscribe('ReservationCreated', auditConsumer);

export const app = express();
app.use(helmet());
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));
// Operational counters (e.g. reservation_rejected, auth_failed); admin only.
app.get('/api/metrics', requireAuth, requireAdmin, (req, res) => res.json(metrics()));
app.use('/api/auth', identity);
app.use('/api/trips', trips);
app.use('/api/reservations', reservations);
app.use('/api/notifications', notifications);
app.use('/api/reports', moderation);

app.use(notFound);
app.use(errorHandler);
