import { viewerLanguage } from '@common/frontend-hass';
import { entitiesChanged } from '@common/hass-changed';
import { setLanguage } from '@common/localize';
import { makeupChanged } from '@delegates/utils/card-snapshot';
import type { HomeAssistant } from '@hass/types';
import equal from 'fast-deep-equal';
import type { ReactiveControllerHost } from 'lit';

/** What a card's snapshot always lists: every entity a part of the card reads. */
interface Watching {
  readonly watched: readonly (string | null | undefined)[];
}

/**
 * How a card works out its snapshot from Home Assistant and its config,
 * keeping each part of its last snapshot that did not change.
 */
type WorkOut<C, S> = (hass: HomeAssistant, config: C, previous?: S) => S;

/**
 * A card's reading of Home Assistant. Home Assistant hands a card a new
 * `hass` whenever anything in the house changes, and a new config whenever
 * its YAML does; the card hands both to its reader and draws from
 * `snapshot`. The reader puts the card's words in the viewer's language,
 * works the snapshot out again when the registries or the config changed,
 * and asks the card to draw again only for news: a new snapshot, a new
 * language, or a change to an entity the card's parts read.
 */
export class CardReader<C extends object, S extends Watching> {
  private _hass?: HomeAssistant;
  private _config?: C;
  private _snapshot?: S;

  /**
   * @param {ReactiveControllerHost} _host - The card
   * @param {WorkOut<C, S>} _workOut - How the card works out its snapshot
   */
  constructor(
    private readonly _host: ReactiveControllerHost,
    private readonly _workOut: WorkOut<C, S>,
  ) {}

  /** The `hass` the card last had, once it has had one. */
  get hass(): HomeAssistant | undefined {
    return this._hass;
  }

  /** The config the card last had, once it has had one. */
  get config(): C | undefined {
    return this._config;
  }

  /** What the card reads, once it has both a `hass` and a config. */
  get snapshot(): S | undefined {
    return this._snapshot;
  }

  /**
   * Takes the card's config. One equal to the last changes nothing.
   * @param {C} config - The config
   * @returns {boolean} False when it equals the last one
   */
  setConfig(config: C): boolean {
    if (equal(config, this._config)) return false;
    this._config = config;
    this._workOutAgain();
    this._host.requestUpdate();
    return true;
  }

  /**
   * Takes a new `hass` from Home Assistant.
   * @param {HomeAssistant} hass - The `hass` now
   */
  setHass(hass: HomeAssistant): void {
    const previous = this._hass;
    this._hass = hass;
    // the words change with the viewer's language, whatever else did not
    let news = setLanguage(viewerLanguage(hass));
    if (!previous || makeupChanged(previous, hass)) {
      news = this._workOutAgain() || news;
    }
    if (
      previous &&
      this._snapshot &&
      entitiesChanged(previous, hass, this._snapshot.watched)
    ) {
      news = true;
    }
    if (news) this._host.requestUpdate();
  }

  /**
   * Works the snapshot out again, keeping the last one where nothing in it
   * changed.
   * @returns {boolean} True when the snapshot is a new one
   */
  private _workOutAgain(): boolean {
    if (!this._hass || !this._config) return false;
    const previous = this._snapshot;
    this._snapshot = this._workOut(this._hass, this._config, previous);
    return this._snapshot !== previous;
  }
}
