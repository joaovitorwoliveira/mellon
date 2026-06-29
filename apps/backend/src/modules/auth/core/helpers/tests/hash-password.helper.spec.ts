import { hashPassword, verifyPassword } from '../hash-password.helper';

describe('hash-password helper', () => {
  it('hashes a password to a non-plaintext bcrypt string', async () => {
    const hash = await hashPassword('plaintext1');

    expect(hash).not.toBe('plaintext1');
    expect(hash.startsWith('$2')).toBe(true);
  });

  it('verifies a matching password and rejects a wrong one', async () => {
    const hash = await hashPassword('plaintext1');

    await expect(verifyPassword('plaintext1', hash)).resolves.toBe(true);
    await expect(verifyPassword('wrong', hash)).resolves.toBe(false);
  });
});
