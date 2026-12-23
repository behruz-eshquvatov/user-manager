import {VerificationService} from "./verificationService.js";
import crypto from 'node:crypto';
import { BadRequestError, ForbiddenError } from '../errors/AppError.js';
import { hashPassword, verifyPassword, validatePassword, isLegacyPasswordHash } from './passwordService.js';

class AuthService {
    constructor(uRepo, tokenService) {
        this.users = uRepo;
        this.tokens = tokenService;
    }
    async register(payload){
        const user = await this.users.createUser(payload);
        const token = crypto.randomBytes(32).toString('hex');
        await this.users.setVerificationToken(user.email, token);

        const verifier = new VerificationService(user.email)

        verifier.sendVerificationLink(token).catch((err) => {
            console.error('Failed to send verification email:', err);
            console.log('trying again.');
            this.resendVerification(user.email, token);
        })
        return user
    }
    async login(payload){
        if (typeof payload?.email !== 'string' || !payload.email.trim() ||
            typeof payload?.password !== 'string' || !payload.password) {
            throw Object.assign(new Error('Email and password are required'), { status: 400 });
        }
        validatePassword(payload.password);
        const findUser = await this.users.getUserByEmail(payload.email.trim());
        if (!findUser) throw Object.assign(new Error('Invalid email or password'), { status: 401 });
        if (findUser.status === 'blocked') throw Object.assign(new Error('User is blocked'), { status: 403 });
        if (!(await verifyPassword(payload.password, findUser.password))) {
            throw Object.assign(new Error('Invalid email or password'), { status: 401 });
        }
        if (isLegacyPasswordHash(findUser.password)) {
            await this.users.updatePasswordHash(findUser.id, findUser.password, await hashPassword(payload.password));
        }
        await this.users.updateUserLastSeen(payload.email.trim())
        return { accessToken: this.tokens.issue(findUser.id), tokenType: 'Bearer', expiresIn: this.tokens.expiresIn };
    }
    async verifyEmail(token) {
        if (typeof token !== 'string' || !token.trim()) {
            throw new BadRequestError('Verification token is missing or invalid.');
        }
        const verified = await this.users.verifyEmailByToken(token);
        if (verified) return 'successfully verified';

        const status = await this.users.getStatusByVerificationToken(token);
        if (status === 'blocked') throw new ForbiddenError('Blocked accounts cannot verify email.', 'ACCOUNT_BLOCKED');
        throw new BadRequestError('Token is expired or invalid.');
    }
    async resendVerification(email, token) {
        const verifier = new VerificationService(email);
        try {
            await verifier.sendVerificationLink(token);
        } catch (err) {
            console.error('Retry failed to send verification email:', err);
        }
    }
}
export {AuthService}
