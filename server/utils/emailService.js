import nodemailer from 'nodemailer';
const requiredVars = ["EMAIL_HOST", "EMAIL_PORT", "EMAIL_USER", "EMAIL_PASS"];

const getMissingEmailVars = () => requiredVars.filter((key) => !process.env[key]);

const getTransporter = () => {
    const missingVars = getMissingEmailVars();
    if (missingVars.length > 0) {
        throw new Error(`Email configuration missing: ${missingVars.join(", ")}`);
    }

    return nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: Number(process.env.EMAIL_PORT),
        secure: process.env.EMAIL_SECURE === 'true',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });
};

export const checkEmailTransport = async () => {
    const transporter = getTransporter();
    await transporter.verify();
    return true;
};

export const sendEmail = async (to, subject, htmlContent) => {
    try {
        const transporter = getTransporter();
        const mailOptions = {
            from: process.env.EMAIL_FROM_ADDRESS || process.env.EMAIL_USER, 
            to,
            subject,
            html: htmlContent,
        };
        await transporter.sendMail(mailOptions);
        console.log(`Email sent successfully to ${to}`);
        return true;
    } catch (error) {
        console.error(`Failed to send email to ${to}:`, error);
        throw new Error(`Email sending failed (${error?.code || "UNKNOWN"}): ${error?.message || "Unknown SMTP error"}`);
    }
};
