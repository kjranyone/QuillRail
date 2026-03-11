import { Resend } from 'resend';
import { getCloudflareContext } from "@opennextjs/cloudflare";

export async function sendPasswordResetEmail(email: string, resetUrl: string) {
  const { env } = getCloudflareContext();
  const provider = (env.EMAIL_PROVIDER as string) || 'none';
  const from = (env.EMAIL_FROM as string) || 'onboarding@resend.dev';
  const apiKey = (env.RESEND_API_KEY as string);

  if (provider === 'resend' && apiKey) {
    const resend = new Resend(apiKey);
    try {
      await resend.emails.send({
        from,
        to: email,
        subject: 'Reset your password',
        html: `<p>Click <a href="${resetUrl}">here</a> to reset your password.</p>`
      });
    } catch (error) {
      console.error('Failed to send email via Resend:', error);
      // Fallback to log in case of error
      console.log('--- PASSWORD RESET EMAIL (FALLBACK LOG) ---');
      console.log(`To: ${email}`);
      console.log(`Reset URL: ${resetUrl}`);
      console.log('-------------------------------------------');
    }
  } else {
    console.log('--- PASSWORD RESET EMAIL (MOCK) ---');
    console.log(`To: ${email}`);
    console.log(`Reset URL: ${resetUrl}`);
    console.log('-----------------------------------');
  }
}
