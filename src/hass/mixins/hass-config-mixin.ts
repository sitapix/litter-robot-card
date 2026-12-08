import type { LitElement } from 'lit';
import type { HomeAssistant } from '../types';
import type { Constructor } from './constructor';

export interface HassConfigInterface<TConfig = unknown> {
  hass: HomeAssistant;
  config: TConfig;
}

/**
 * Provides non-decorated `hass` and `config` fields.
 *
 * These are intentionally NOT `@property()` to avoid Lit reactive property
 * plumbing/attribute semantics, and so that the constant stream of `hass`
 * objects does not re-render every element. They do ask for a render for the
 * two changes an element cannot learn any other way: a new `config`, and a
 * `hass` whose language or state formatting changed.
 */
export const HassConfigMixin = <
  T extends Constructor<LitElement>,
  TConfig = unknown,
>(
  superClass: T,
): T & Constructor<InstanceType<T> & HassConfigInterface<TConfig>> => {
  class HassConfigClass extends superClass {
    private _hass!: HomeAssistant;
    private _config!: TConfig;

    public get hass(): HomeAssistant {
      return this._hass;
    }

    public set hass(hass: HomeAssistant) {
      const old = this._hass;
      this._hass = hass;
      if (
        old &&
        hass &&
        (old.language !== hass.language ||
          old.locale?.language !== hass.locale?.language ||
          old.formatEntityState !== hass.formatEntityState)
      ) {
        this.requestUpdate();
      }
    }

    public get config(): TConfig {
      return this._config;
    }

    public set config(config: TConfig) {
      const old = this._config;
      this._config = config;
      if (old !== config) this.requestUpdate();
    }
  }

  return HassConfigClass as unknown as T &
    Constructor<InstanceType<T> & HassConfigInterface<TConfig>>;
};
