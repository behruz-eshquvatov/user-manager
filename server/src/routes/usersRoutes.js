import {Router} from 'express';

const createUsersRoutes = (userController) => {
    const router = Router()

    router.get('/', (req, res, next) => userController.list(req, res, next))
    router.delete('/bulk-delete', (req, res, next) => userController.bulkDelete(req, res, next))
    router.delete('/unverified', (req, res, next) => userController.deleteUnverified(req, res, next))
    router.post('/bulk-block', (req, res, next) => userController.bulkBlock(req, res, next))
    router.post('/bulk-unblock', (req, res, next) => userController.bulkUnblock(req, res, next))
    router.delete('/:id', (req, res, next) => userController.remove(req, res, next))
    router.post('/:id/block', (req, res, next) => userController.block(req, res, next))
    router.post('/:id/unblock', (req, res, next) => userController.unblock(req, res, next))

    return router
}

export {createUsersRoutes}
