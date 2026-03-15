export interface VerificationToken {
  identifier: string;
  token: string;
  expires: Date;
}

export interface TokenRepository {
  create(token: VerificationToken): Promise<VerificationToken>;
  find(identifier: string, token: string): Promise<VerificationToken | null>;
  delete(identifier: string, token: string): Promise<void>;
  deleteExpired(): Promise<number>;
}
