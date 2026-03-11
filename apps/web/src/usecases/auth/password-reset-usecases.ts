import { UserRepository } from "@/domain/repositories/user-repository";
import { TokenRepository } from "@/domain/repositories/token-repository";
import { sendPasswordResetEmail } from "@/lib/mail";
import { hashPassword } from "@/lib/hash";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export class PasswordResetUseCases {
  constructor(
    private userRepository: UserRepository,
    private tokenRepository: TokenRepository,
  ) {}

  async requestPasswordReset(email: string): Promise<void> {
    const { env } = getCloudflareContext();
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      if (env.EMAIL_PROVIDER === "none") {
        console.log(
          `Password reset requested for non-existent email: ${email}`,
        );
      }
      return;
    }

    const token = crypto.randomUUID();
    const expires = new Date(Date.now() + 3600 * 1000);

    await this.tokenRepository.create({
      identifier: email,
      token,
      expires,
    });

    const baseUrl = (env.APP_URL as string) || "http://localhost:3000";
    const resetUrl = `${baseUrl}/login/reset-password?token=${token}&email=${encodeURIComponent(email)}`;

    await sendPasswordResetEmail(email, resetUrl);
  }

  async resetPassword(
    email: string,
    token: string,
    newPassword: string,
  ): Promise<boolean> {
    const { env } = getCloudflareContext();
    const storedToken = await this.tokenRepository.find(email, token);

    if (!storedToken) return false;

    if (new Date(storedToken.expires) < new Date()) {
      await this.tokenRepository.delete(email, token);
      return false;
    }

    const user = await this.userRepository.findByEmail(email);
    if (!user) return false;

    const authSecret = (env.AUTH_SECRET as string) || "fallback-salt";
    const passwordHash = await hashPassword(newPassword, authSecret);

    await this.userRepository.updatePassword(user.id, passwordHash);
    await this.tokenRepository.delete(email, token);

    return true;
  }
}
