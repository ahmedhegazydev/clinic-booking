import { decodeSession, encodeSession } from './session-storage';

describe('session encoding', () => {
  it('round-trips an Arabic name through an ASCII-only value', () => {
    const session = { token: 'abc', user: { id: 1, name: 'أحمد حجازي', phone: '01012345678' } };
    const encoded = encodeSession(session);
    expect(() => btoa(encoded)).not.toThrow(); // what the plugin does on the web
    expect(decodeSession(encoded)).toEqual(session);
  });
});
