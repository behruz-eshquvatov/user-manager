import express from 'express';
import cors from 'cors'
import {createAuthRoutes} from "./routes/authRoutes.js";
import {createUsersRoutes} from "./routes/usersRoutes.js";
import { errorHandler } from './middleware/errorHandler.js';

const createApp = (authController, userController, authenticate) => {
    const app = express()

    app.use(cors({ origin: process.env.APP_URL, credentials: true }));
    app.use(express.json());

    app.use('/api/v1/auth', createAuthRoutes(authController))
    app.use('/api/v1/users', authenticate, createUsersRoutes(userController))

    app.use(errorHandler);

    return app
}
export {createApp};
