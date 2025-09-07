export function verificationEmailTemplate(name, link) {
  return `
    <div style="font-family: Arial, sans-serif;">
      <h2>Hi ${name},</h2>
      <p>Please verify your email by clicking the link below:</p>
      <a href="${link}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none;">Verify Email</a>
      <p>This link will expire in 10 minutes.</p>
    </div>
  `;
}

export function resetPasswordEmailTemplate(name, link) {
  return `
    <div style="font-family: Arial, sans-serif;">
      <h2>Hi ${name},</h2>
      <p>Click the button below to reset your password:</p>
      <a href="${link}" style="background: #28a745; color: white; padding: 10px 20px; text-decoration: none;">Reset Password</a>
      <p>This link will expire in 10 minutes.</p>
    </div>
  `;
}
