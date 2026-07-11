export type RepoOwnerAndName = {
  owner: string;
  repo: string;
};

export function splitRepoFullName(repoFullName: string): RepoOwnerAndName {
  const separatorIndex = repoFullName.indexOf('/');
  if (separatorIndex <= 0 || separatorIndex === repoFullName.length - 1) {
    throw new Error(`Repository full name "${repoFullName}" is not in "owner/repo" form.`);
  }
  return {
    owner: repoFullName.slice(0, separatorIndex),
    repo: repoFullName.slice(separatorIndex + 1),
  };
}
