import jwt from 'jsonwebtoken';

class TokenService {
    constructor(secret = process.env.JWT_SECRET) {
        if (typeof secret !== 'string' || Buffer.byteLength(secret) < 32) {
            throw new Error('JWT_SECRET must contain at least 32 bytes.');
        }
        this.secret = secret;
        this.expiresIn = 3600;
    }

    issue(userId) {
        return jwt.sign({}, this.secret, {
            algorithm: 'HS256',
            subject: String(userId),
            issuer: 'task5-server',
            audience: 'task5-api',
            expiresIn: this.expiresIn,
        });
    }

    verify(token) {
        const claims = jwt.verify(token, this.secret, {
            algorithms: ['HS256'],
            issuer: 'task5-server',
            audience: 'task5-api',
        });
        if (!/^\d+$/.test(claims.sub) || !Number.isSafeInteger(Number(claims.sub)) || Number(claims.sub) <= 0) {
            throw new Error('Invalid token subject');
        }
        return Number(claims.sub);
    }
}

export { TokenService };
