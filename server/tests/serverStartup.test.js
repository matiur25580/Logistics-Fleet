const { startServer } = require('../server');

describe('database startup boundary', () => {
  const originalMongoUri = process.env.MONGO_URI;

  afterEach(() => {
    if (originalMongoUri === undefined) delete process.env.MONGO_URI;
    else process.env.MONGO_URI = originalMongoUri;
  });

  test('does not attempt to start without a configured database URI', async () => {
    delete process.env.MONGO_URI;
    const connect = jest.fn();
    const listen = jest.fn();

    await expect(startServer({ connect, listen })).rejects.toThrow(/MONGO_URI must be configured/);
    expect(connect).not.toHaveBeenCalled();
    expect(listen).not.toHaveBeenCalled();
  });

  test('does not listen when MongoDB connection fails', async () => {
    process.env.MONGO_URI = 'mongodb://invalid.example/test';
    const connect = jest.fn().mockRejectedValue(new Error('database unavailable'));
    const listen = jest.fn();

    await expect(startServer({ connect, listen })).rejects.toThrow('database unavailable');
    expect(connect).toHaveBeenCalledWith(process.env.MONGO_URI);
    expect(listen).not.toHaveBeenCalled();
  });
});
