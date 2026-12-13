// Native Kotlin module is not available under Jest; replace it with auto-created jest.fn() stubs.
jest.mock('./modules/device-info/src/DeviceInfoProModule', () => ({
  __esModule: true,
  default: new Proxy(
    {},
    {
      get(target, prop) {
        if (typeof prop !== 'string' || prop === 'then') return undefined;
        if (!(prop in target)) target[prop] = jest.fn();
        return target[prop];
      },
    }
  ),
}));
