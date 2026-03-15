import { UserRepository } from "@/domain/repositories/user-repository";
import { AuthorProfile, User } from "@/domain/models/user";

export class AuthorUseCases {
  constructor(private userRepository: UserRepository) {}

  async getAuthorProfile(userId: string): Promise<User | null> {
    return this.userRepository.findById(userId);
  }

  async updateAuthorProfile(
    userId: string,
    profile: Partial<AuthorProfile>,
  ): Promise<User | null> {
    return this.userRepository.updateAuthorProfile(userId, profile);
  }

  async getAllUsers(): Promise<User[]> {
    return this.userRepository.findAll();
  }

  async deleteUser(id: string): Promise<void> {
    return this.userRepository.delete(id);
  }

  async updateUserRole(id: string, role: User["role"]): Promise<User | null> {
    return this.userRepository.updateRole(id, role);
  }
}
