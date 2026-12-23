import {Router} from 'express'

const createAuthRoutes = (authController) => {
    const router = Router()

    router.post('/login', (req,res, next) =>  authController.login(req, res, next))
    router.post('/register', (req,res, next) =>  authController.register(req, res, next))
    router.post('/verify', (req, res, next) =>  authController.verifyEmail(req, res, next))

    return router
}
export {createAuthRoutes}