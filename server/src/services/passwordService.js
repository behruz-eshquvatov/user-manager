import bcrypt from 'bcrypt';
import crypto from 'node:crypto';

const BCRYPT_ROUNDS = 12;

const validatePassword = password => {
    if (typeof password !== 'string' || !password || Buffer.byteLength(password, 'utf8') > 72) {
        throw Object.assign(new Error('Password must contain between 1 and 72 UTF-8 bytes'), { status: 400 });
    }
};

const hashPassword = async password => {
    validatePassword(password);
    return bcrypt.hash(password, BCRYPT_ROUNDS);
};

const isLegacyPasswordHash = hash => typeof hash === 'string' && /^[a-f0-9]{64}$/.test(hash);

const verifyPassword = async (password, storedHash) => {
    validatePassword(password);
    if (isLegacyPasswordHash(storedHash)) {
        // Compatibility only: successful logins replace the old hash with bcrypt.
        const candidate = crypto.createHash('sha256').update(password).digest();
        return crypto.timingSafeEqual(candidate, Buffer.from(storedHash, 'hex'));
    }
    if (typeof storedHash !== 'string') return false;
    return bcrypt.compare(password, storedHash);
};

export { hashPassword, verifyPassword, validatePassword, isLegacyPasswordHash };
