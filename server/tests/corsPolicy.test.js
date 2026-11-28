const { parseAllowedOrigins, createOriginValidator } = require('../utils/corsPolicy');

describe('exact-origin CORS policy', () => {
  test('parses a comma-separated allowlist into exact origins', () => {
    expect(parseAllowedOrigins('https://app.example.com,http://localhost:5173')).toEqual(
      new Set(['https://app.example.com', 'http://localhost:5173'])
    );
  });

  test('rejects wildcard, paths, and malformed origins', () => {
    expect(() => parseAllowedOrigins('*')).toThrow(/valid absolute origins/);
    expect(() => parseAllowedOrigins('https://app.example.com/dashboard')).toThrow(/exact HTTP\(S\) origins/);
    expect(() => parseAllowedOrigins('not-an-origin')).toThrow(/valid absolute origins/);
  });

  test('allows only exact configured browser origins and non-browser requests', () => {
    const validator = createOriginValidator(new Set(['https://app.example.com']));
    const allowed = jest.fn();
    const blocked = jest.fn();
    const noOrigin = jest.fn();

    validator('https://app.example.com', allowed);
    validator('https://evil.example', blocked);
    validator(undefined, noOrigin);

    expect(allowed).toHaveBeenCalledWith(null, true);
    expect(blocked.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(noOrigin).toHaveBeenCalledWith(null, true);
  });
});
