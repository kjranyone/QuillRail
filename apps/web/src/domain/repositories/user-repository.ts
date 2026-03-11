import { User, AuthorProfile } from '../models/user';

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  updateAuthorProfile(id: string, profile: Partial<AuthorProfile>): Promise<User | null>;
}
