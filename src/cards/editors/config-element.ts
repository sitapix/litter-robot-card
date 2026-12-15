let editors: Promise<typeof import('./editors') | undefined> | undefined;

/** Both cards share one download, even when Lovelace asks for both at once. */
export const configElement = async (
  name: 'litter-robot-card-editor' | 'litter-robot-pet-card-editor',
): Promise<HTMLElement | undefined> => {
  editors ??= import('./editors').catch((error: unknown) => {
    // A missing module should leave Lovelace's YAML editor available.
    console.warn('Litter-Robot Card could not load its visual editors', error);
    editors = undefined;
    return undefined;
  });
  return (await editors) && document.createElement(name);
};
