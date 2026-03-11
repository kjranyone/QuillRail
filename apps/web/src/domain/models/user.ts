export interface User {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  role: 'admin' | 'editor' | 'viewer';
  displayName: string | null;
  bio: string | null;
  websiteUrl: string | null;
  socialLinks: SocialLinks | null;
}

export interface SocialLinks {
  twitter?: string;
  github?: string;
  instagram?: string;
}

export interface AuthorProfile {
  displayName: string | null;
  bio: string | null;
  websiteUrl: string | null;
  socialLinks: SocialLinks | null;
  image: string | null;
}
