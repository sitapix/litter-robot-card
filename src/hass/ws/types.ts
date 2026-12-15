/**
 * https://github.com/home-assistant/home-assistant-js-websocket/blob/master/lib/types.ts
 */

export type UnsubscribeFunc = () => void;

/** Only the part of the server's configuration the card reads. */
export type HassConfig = {
  time_zone: string;
};

export type MessageBase = {
  id?: number;
  type: string;
  // biome-ignore lint/suspicious/noExplicitAny: Match Home Assistant's websocket message type.
  [key: string]: any;
};

export type HassServiceTarget = {
  entity_id?: string | string[];
  device_id?: string | string[];
};

export type HassEntityBase = {
  entity_id: string;
  state: string;
  last_changed: string;
  last_updated: string;
  attributes: HassEntityAttributeBase;
};

export type HassEntityAttributeBase = {
  friendly_name?: string;
  unit_of_measurement?: string;
  device_class?: string;
  state_class?: string;
};

export type HassEntity = HassEntityBase & {
  attributes: { [key: string]: unknown };
};

export type HassEntities = { [entity_id: string]: HassEntity };

export interface Connection {
  subscribeMessage<Result>(
    callback: (result: Result) => void,
    subscribeMessage: MessageBase,
    options?: {
      resubscribe?: boolean;
      preCheck?: () => boolean | Promise<boolean>;
    },
  ): Promise<UnsubscribeFunc>;
}
