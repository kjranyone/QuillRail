export interface Tag {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
}

export interface CreateTagParams {
  name: string;
  slug?: string;
}
