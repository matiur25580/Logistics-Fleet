const auditRouter = require('../routes/audit');

describe('audit log API surface', () => {
  const routes = auditRouter.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: Object.keys(layer.route.methods),
    }));

  test('exposes only the admin read endpoint', () => {
    expect(routes).toEqual([{ path: '/', methods: ['get'] }]);
  });

  test('does not expose a destructive clear or delete endpoint', () => {
    expect(routes.some((route) => route.methods.some((method) => ['delete', 'put', 'patch'].includes(method)))).toBe(false);
    expect(routes.some((route) => route.path.includes('clear'))).toBe(false);
  });
});
