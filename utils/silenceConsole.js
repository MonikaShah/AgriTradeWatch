// In release builds, drop console.log / info / debug output. The app has a few
// hundred debug logs that slow the JS thread and can write personal data
// (locations, profile data, tokens in request logs) to the device log.
// console.warn and console.error are kept so crash reporting still works.
if (!__DEV__) {
  const noop = () => {};
  console.log = noop;
  console.info = noop;
  console.debug = noop;
}
