const errorHandler = (err, req, res, next) => {
    if (res.headersSent) return next(err);

    let status = err.statusCode ?? err.status ?? 500;
    let message = err.message;
    let code = err.code;

    switch (err.code) {
        case '23505':
            status = 409;
            message = 'Resource already exists.';
            code = 'CONFLICT';
            break;
        case '22P02':
        case '23503':
        case '23514':
            status = 400;
            message = 'Invalid input or referenced record.';
            code = 'BAD_REQUEST';
            break;
    }

    if (err.type === 'entity.parse.failed') {
        status = 400;
        message = 'Invalid JSON payload.';
        code = 'BAD_REQUEST';
    }

    if (!Number.isInteger(status) || status < 400 || status >= 500) {
        console.error(err);
        return res.status(500).json({
            error: 'Internal server error',
            code: 'INTERNAL_ERROR',
        });
    }
    const response = { error: message, code: code ?? 'REQUEST_ERROR' };
    if (err.details != null) response.details = err.details;
    return res.status(status).json(response);
}

export {errorHandler};