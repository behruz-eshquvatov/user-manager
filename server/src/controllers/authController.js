class AuthController {
    constructor(authService) {
        this.auth = authService;
    }

    async register(req, res, next) {
        try {
            const user = await this.auth.register(req.body);
            return res.status(201).json({ user });
        } catch (err) {
            return next(err);
        }
    }

    async login(req, res, next) {
        try {
            const result = await this.auth.login(req.body);
            res.set('Cache-Control', 'no-store');
            return res.status(200).json(result);
        } catch (err) {
            return next(err);
        }
    }

    async verifyEmail(req, res, next) {
        try {
            const token = req.query.token;
            const message = await this.auth.verifyEmail(token);
            return res.status(200).json({ message });
        } catch (err) {
            return next(err);
        }
    }
}

export { AuthController };