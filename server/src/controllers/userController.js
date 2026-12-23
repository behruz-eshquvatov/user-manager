class UserController {
    constructor(usersRepo) {
        this.users = usersRepo;
    }

    async list(req, res, next) {
        try {
            const users = await this.users.getAllUsers();
            return res.status(200).json({ users });
        } catch (err) {
            return next(err);
        }
    }

    async remove(req, res, next) {
        try {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ error: 'Invalid user id' });
            }
            await this.users.deleteUser(id);
            return res.status(200).json({ deletedId: id });
        } catch (err) {
            return next(err);
        }
    }

    async bulkDelete(req, res, next) {
        try {
            const ids = req.body?.ids;
            if (!Array.isArray(ids) || ids.length === 0 || !ids.every(id => Number.isSafeInteger(id) && id > 0 && id <= 2147483647)) {
                return res.status(400).json({ error: 'ids must be a non-empty array of positive integer user IDs' });
            }
            const deleted = await this.users.deleteUsers(ids);
            return res.status(200).json({ deleted });
        } catch (err) {
            return next(err);
        }
    }

    async bulkBlock(req, res, next) {
        return this.changeStatuses(req, res, next, 'blockUsers');
    }

    async bulkUnblock(req, res, next) {
        return this.changeStatuses(req, res, next, 'unblockUsers');
    }

    async changeStatuses(req, res, next, method) {
        const ids = req.body?.ids;
        if (!Array.isArray(ids) || !ids.length || !ids.every(id => Number.isSafeInteger(id) && id > 0 && id <= 2147483647)) {
            return res.status(400).json({ error: 'ids must be a non-empty array of positive integer user IDs' });
        }
        try {
            const changed = await this.users[method](ids);
            return res.json({ changed });
        } catch (err) {
            return next(err);
        }
    }

    async deleteUnverified(req, res, next) {
        try {
            const deleted = await this.users.deleteUnverifiedUsers();
            return res.json({ deleted });
        } catch (err) {
            return next(err);
        }
    }

    async block(req, res, next) {
        try {
            const id = Number(req.params.id);
            const user = await this.users.blockUser(id);
            if (!user) return res.status(404).json({ error: 'User not found or already blocked' });
            return res.status(200).json({ user });
        } catch (err) {
            return next(err);
        }
    }

    async unblock(req, res, next) {
        try {
            const id = Number(req.params.id);
            const user = await this.users.unblockUser(id);
            if (!user) return res.status(404).json({ error: 'User not found or not blocked' });
            return res.status(200).json({ user });
        } catch (err) {
            return next(err);
        }
    }
}

export {UserController};