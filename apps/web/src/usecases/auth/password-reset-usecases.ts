import { UserRepository } from "@/domain/repositories/user-repository";
import { TokenRepository } from "@/domain/repositories/token-repository";
import { sendPasswordResetEmail } from "@/lib/mail";
import { hashPassword } from "@/lib/hash";

export class PasswordResetUseCases {
  constructor(
    private userRepository: UserRepository,
    private tokenRepository: TokenRepository,
  ) {}

  async requestPasswordReset(email: string): Promise<void> {
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      return;
    }

    await this.tokenRepository.deleteExpired();

    const token = crypto.randomUUID();
    const expires = new Date(Date.now() + 3600 * 1000);

    await this.tokenRepository.create({
      identifier: email,
      token,
      expires,
    });

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const resetUrl = `${baseUrl}/login/reset-password?token=${token}&email=${encodeURIComponent(email)}`;

    await sendPasswordResetEmail(email, resetUrl);
  }

  async resetPassword(
    email: string,
    token: string,
    newPassword: string,
  ): Promise<boolean> {
    const storedToken = await this.tokenRepository.find(email, token);

    if (!storedToken) return false;

    if (new Date(storedToken.expires) < new Date()) {
      await this.tokenRepository.delete(email, token);
      return false;
    }

    const user = await this.userRepository.findByEmail(email);
    if (!user) return false;

    const passwordHash = await hashPassword(newPassword);

    await this.userRepository.updatePasswordAndInvalidateSessions(
      user.id,
      passwordHash,
    );
    await this.tokenRepository.delete(email, token);

    return true;
  }
}
