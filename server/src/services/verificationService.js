import { Resend } from 'resend'
const resend = new Resend(process.env.RESEND_API_KEY)
const sender = process.env.SENDER
const url = process.env.APP_URL

class VerificationService {
    constructor (email) {
        this.email = email
    }
    async sendVerificationLink (token) {
        const verificationUrl = `${url}/verification?token=${encodeURIComponent(token)}`
        const r = await resend.emails.send({
            from: sender,
            to: [this.email],
            subject: 'Verify your email',
            html: `<a href="${verificationUrl}">Verify email</a>`,
        });
        if (r.error){
            throw new Error(`Verification link failed: ${JSON.stringify(r.error)}`)
        }
    }
}

export { VerificationService }