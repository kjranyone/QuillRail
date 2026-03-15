import { User, AuthorProfile } from "../models/user";

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findAll(): Promise<User[]>;
  updateAuthorProfile(
    id: string,
    profile: Partial<AuthorProfile>,
  ): Promise<User | null>;
  updatePassword(id: string, passwordHash: string): Promise<void>;
  updatePasswordAndInvalidateSessions(
    id: string,
    passwordHash: string,
  ): Promise<void>;
  deleteSessionsByUserId(userId: string): Promise<void>;
  getPasswordChangedAt(id: string): Promise<Date | null>;
  delete(id: string): Promise<void>;
  updateRole(id: string, role: User["role"]): Promise<User | null>;
}
