const createAuthenticate = (tokens, users) => async (req, res, next) => {
    const match = /^Bearer ([^\s]+)$/i.exec(req.get('authorization') ?? '');
    if (!match) return res.status(401).json({ error: 'Bearer token required' });

    let userId;
    try {
        userId = tokens.verify(match[1]);
    } catch {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
    try {
        const user = await users.getUserByID(userId);
        if (!user) return res.status(401).json({ error: 'User no longer exists' });
        if (user.status === 'blocked') return res.status(403).json({ error: 'User is blocked' });
        req.user = { id: user.id, status: user.status };
        return next();
    } catch (err) {
        return next(err);
    }
};

export { createAuthenticate };
