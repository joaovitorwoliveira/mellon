import type { RepoConnection } from '@prisma/client';

export type CreateRepoConnectionRecord = {
  workspaceId: string;
  installationId: number;
  accountLogin: string;
  repoFullName: string;
  branch: string;
};

export type RepoConnectionRepositoryContract = {
  findManyByWorkspace(workspaceId: string): Promise<RepoConnection[]>;
  findByWorkspaceAndRepo(workspaceId: string, repoFullName: string): Promise<RepoConnection | null>;
  findByWorkspaceAndId(workspaceId: string, id: string): Promise<RepoConnection | null>;
  create(input: CreateRepoConnectionRecord): Promise<RepoConnection>;
  delete(id: string): Promise<void>;
};
