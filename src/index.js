import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import morgan from 'morgan';
import routes from './routes/index.js';
import { webhookController } from './controllers/webhookController.js';

dotenv.config();

const app = express();

/**
 * Stripe Webhook Route: Use raw body parser specifically for Stripe
 * This must come BEFORE any express.json() middleware.
 */
app.use(
  '/payment/stripe-webhook',
  express.raw({ type: 'application/json' }),
  webhookController
);

/* Logging middleware */
const logFormat = process.env.NODE_ENV === 'development' ? 'dev' : 'combined';
app.use(morgan(logFormat));

/* CORS middleware */
const whitelist = [
  "https://use-rise.com",
  "https://ai.use-rise.com",
  "https://dashboard.use-rise.com",
  "http://localhost:8080"
];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || whitelist.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true
};
app.use(cors(corsOptions));

/* Body parsing middleware */
app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ extended: true, limit: '30mb' }));

/* Debug request body for login */
app.use((req, res, next) => {
  if (req.path === '/auth/login' && req.method === 'POST') {
    console.log('[DEBUG] /auth/login body:', req.body);
  }
  next();
});

/* Application routes */
app.use(routes);

/* Root route */
app.get('/chalby', (req, res) => {
  res.send('RISE-AI Server is Working Fine.');
});

/* Redirect to HTTPS in production */
app.use((req, res, next) => {
  if (req.protocol !== 'https' && process.env.NODE_ENV === 'production') {
    return res.redirect(`https://${req.headers.host}${req.url}`);
  }
  next();
});

/* MongoDB Connection */
const CONNECTION_URL = process.env.CONNECTION_URL;
const PORT = process.env.PORT || 8080;

mongoose
  .connect(CONNECTION_URL, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB Connected...'))
  .then(() =>
    app.listen(PORT, () => console.log(`Server Running on Port: ${PORT}`))
  )
  .catch((error) => console.log(`${error} did not connect`));
