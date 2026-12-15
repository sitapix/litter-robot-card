/**
 * https://github.com/home-assistant/frontend/blob/dev/src/dialogs/more-info/ha-more-info-dialog.ts
 */

export interface MoreInfoDialogParams {
  entityId: string | null;
  // biome-ignore lint/suspicious/noExplicitAny: Match Home Assistant's dialog data type.
  data?: Record<string, any>;
}
