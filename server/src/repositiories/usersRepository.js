import crypto from 'node:crypto';
import { hashPassword } from '../services/passwordService.js';
import { ConflictError } from '../errors/AppError.js';

class  UserRepository {
    constructor(pool) {
        this.pool = pool
    }
    async getAllUsers() {
        try {
            const res = await this.pool.query('select id, name, email, last_seen, position, company, status from users ORDER BY last_seen DESC, id DESC')
            return res.rows;
        }catch (err){
            throw err;
        }
    }
    async getUserByID(id) {
        try {
            const res = await this.pool.query('select id, name, last_seen, position, company, password, status from users where id = $1', [id])
            return res.rows[0] ?? null;
        }catch (err) {
            throw err;
        }
    }

    async getUserByEmail(email) {
        try {
            const res = await this.pool.query('select id, name, last_seen, position, company, password, status from users where lower(email) = lower($1)', [email])
            return res.rows[0] ?? null;
        }catch (err) {
            throw err
        }
    }
    _hashToken(token) {
        return crypto.createHash('sha256').update(token).digest('hex')
    }
    async createUser(payload) {
        if (!payload?.name) throw new Error('Name is missing.');
        if (!payload?.password) throw new Error('Password is missing.');
        if (!payload?.email) throw new Error('Email is missing.');
        try {
            const res = await this.pool.query(
                `INSERT INTO users (name, password, email, position, company)
                 VALUES ($1, $2, $3, $4, $5)
                 RETURNING id, name, email, status, created_at, last_seen, position, company`,
                [
                    payload.name.trim(),
                    await hashPassword(payload.password),
                    payload.email.trim(),
                    payload.position ?? null,
                    payload.company ?? null,
                ]
            )
            return res.rows[0];
        }catch (err) {
            if (err.code === '23505') {
                throw new ConflictError('Email already exists.', 'EMAIL_EXISTS');
            }
            throw err
        }
    }

    async updatePasswordHash(id, previousHash, passwordHash) {
        await this.pool.query(
            'UPDATE users SET password = $3 WHERE id = $1 AND password = $2',
            [id, previousHash, passwordHash]
        );
    }

    async deleteUser(id){
        if(!id) throw new Error('Id is missing.');
        if(!(await this.getUserByID(id))) throw new Error('User is missing.');
        try{
            const res = await this.pool.query('delete from users where id = $1', [id])
            return res.rows[0];
        }catch (err){
            throw err
        }
    }
    async deleteUsers(arrayIDs){
        if (arrayIDs.length === 0) throw new Error('Array is empty.');
        try {
            const result = await this.pool.query('DELETE FROM users WHERE id = ANY($1::int[])', [arrayIDs])
            return result.rowCount;
        }catch (err){
            throw err
        }
    }
    async blockUsers(ids) {
        const result = await this.pool.query(
            "UPDATE users SET status = 'blocked' WHERE id = ANY($1::int[]) AND status <> 'blocked' RETURNING id",
            [ids]
        );
        return result.rowCount;
    }

    async unblockUsers(ids) {
        const result = await this.pool.query(
            `UPDATE users SET status = CASE WHEN verification_token IS NULL THEN 'active' ELSE 'unverified' END
             WHERE id = ANY($1::int[]) AND status = 'blocked' RETURNING id`,
            [ids]
        );
        return result.rowCount;
    }

    async deleteUnverifiedUsers() {
        const result = await this.pool.query("DELETE FROM users WHERE status = 'unverified'");
        return result.rowCount;
    }

    async updateUserLastSeen(email){
        try {
            const res = await this.pool.query('update users set last_seen = current_timestamp where lower(email) = lower($1)', [email])
            return res.rows[0];
        }catch (err){
            throw err
        }
    }
    async set_status(status, email){
        try {
            const res = await this.pool.query(
                `UPDATE users
                 SET status = lower($2)
                 WHERE lower(email) = lower($1)
                 AND status IS DISTINCT FROM 'blocked'
                 RETURNING id, email, status`,
                [email, status]
            );
            return res.rows[0] ?? null;
        }catch (err) {
            throw err
        }
    }
    async setVerificationToken(email, token) {
        await this.pool.query(
            `UPDATE users
             SET verification_token = $2,
                 verification_expire_date = NOW() + INTERVAL '24 hours'
             WHERE lower(email) = lower($1)`,
            [email, this._hashToken(token)]
        );
    }
    async verifyEmailByToken(token) {
        const res = await this.pool.query(
            `UPDATE users
             SET status = 'active',
                 verification_token = NULL,
                 verification_expire_date = Null
             WHERE verification_token = $1
             AND status = 'unverified'
             AND verification_expire_date > NOW()
             RETURNING id, email, status`,
            [this._hashToken(token)]
        )
        return res.rows[0] ?? null;
    }
    async getStatusByVerificationToken(token) {
        const res = await this.pool.query(
            'select status from users where verification_token = $1',
            [this._hashToken(token)]
        );
        return res.rows[0]?.status ?? null;
    }
    async unblockUser(id) {
        const res = await this.pool.query(
            `UPDATE users
         SET status = 'active'
         WHERE id = $1 AND status = 'blocked'
         RETURNING id, email, status`,
            [id]
        );
        return res.rows[0] ?? null;
    }
    async blockUser(id) {
        const res = await this.pool.query(
            `UPDATE users
         SET status = 'blocked'
         WHERE id = $1 AND status IN ('active', 'unverified')
         RETURNING id, email, status`,
            [id]
        );
        return res.rows[0] ?? null;
    }
}
export {UserRepository}
