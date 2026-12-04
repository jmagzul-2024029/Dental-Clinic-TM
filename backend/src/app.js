import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import { authRouter } from './routes/auth.routes.js';
import { clinicsRouter } from './routes/clinics.routes.js';
import { usersRouter } from './routes/users.routes.js';
import { appointmentsRouter } from './routes/appointments.routes.js';
import { staffRouter } from './routes/staff.routes.js';

export const app = express();

app.use(helmet());
app.use(cors({
  origin(origin, cb) {
    const allowed = [config.clientOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'];
    if (!origin || allowed.includes(origin)) return cb(null, true);
    return cb(null, false);
  },
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'dentalcare-api', env: config.nodeEnv });
});

app.use('/api/auth', authRouter);
app.use('/api/clinics', clinicsRouter);
app.use('/api/users', usersRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/staff', staffRouter);

// Error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[api] error', err);
  const status = err.status || 500;
  res.status(status).json({ ok: false, error: err.message || 'Error interno del servidor' });
});
