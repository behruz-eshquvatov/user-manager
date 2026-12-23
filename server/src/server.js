import 'dotenv/config';
import { createApp } from './app.js';
import {AuthController} from './controllers/authController.js';
import {UserController} from './controllers/userController.js';
import {AuthService} from "./services/authService.js";
import {UserRepository} from "./repositiories/usersRepository.js";
import { TokenService } from './services/tokenService.js';
import { createAuthenticate } from './middleware/authenticate.js';
import { pool } from './config/db.js';


const userRepository = new UserRepository(pool);
const tokens = new TokenService();
const authService = new AuthService(userRepository, tokens);

const authController = new AuthController(authService);
const userController = new UserController(userRepository);

const app = createApp(authController, userController, createAuthenticate(tokens, userRepository));
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`http://localhost:${PORT}`);
});
