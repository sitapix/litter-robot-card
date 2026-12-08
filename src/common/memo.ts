/**
 * Returns what `make` built for this key the first time, building it once.
 * @param {Map<K, V>} made - What has been built so far
 * @param {K} key - What tells one from another
 * @param {() => V} make - Builds the one for this key
 * @returns {V} The one for this key
 */
export const memo = <K, V>(made: Map<K, V>, key: K, make: () => V): V => {
  let value = made.get(key);
  if (value === undefined) {
    value = make();
    made.set(key, value);
  }
  return value;
};
