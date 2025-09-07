import nodemailer from 'nodemailer';
import process from 'process';
import dotenv from 'dotenv';
dotenv.config({ path: '/home/ubuntu/RISE_Backend/.env' });

const transporter = nodemailer.createTransport({
  service: 'Gmail', // or other SMTP service
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

export async function sendMail({ to, subject, html }) {
  const mailOptions = {
    from: `RISE <${process.env.MAIL_USER}>`,
    to,
    subject,
    html,
  };

  return transporter.sendMail(mailOptions);
}
