export function splitRepoFullName(fullName: string): { owner: string; repo: string } {
  const slashIndex = fullName.indexOf('/');
  if (slashIndex === -1) {
    throw new Error(`Invalid repository full name: ${fullName}`);
  }
  return {
    owner: fullName.slice(0, slashIndex),
    repo: fullName.slice(slashIndex + 1),
  };
}
