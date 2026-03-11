import { User, AuthorProfile } from '../models/user';

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  updateAuthorProfile(id: string, profile: Partial<AuthorProfile>): Promise<User | null>;
  updatePassword(id: string, passwordHash: string): Promise<void>;
}
