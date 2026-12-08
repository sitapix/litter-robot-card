import '@cards/components/toilet-levels/gauge';
import '@cards/components/toilet-levels/levels';
import { LitterRobotPetCard } from '@cards/pet/card';
import { LitterRobotPetCardEditor } from '@cards/pet/editor';
import { LitterRobotCard } from '@cards/robot/card';
import { LitterRobotCardEditor } from '@cards/robot/editor';
import {
  getEntitySuggestion,
  getPetEntitySuggestion,
} from '@delegates/utils/entity-suggestion';
import { customCards } from '@hass/data/lovelace_custom_cards';
import { resolveCardHelpers } from '@hass/helpers/card-helpers';
import { version } from '../package.json';

// Kick off HA card helper resolution once when the bundle loads
void resolveCardHelpers(globalThis.loadCardHelpers);

customElements.define('litter-robot-card', LitterRobotCard);
customElements.define('litter-robot-card-editor', LitterRobotCardEditor);
customElements.define('litter-robot-pet-card', LitterRobotPetCard);
customElements.define('litter-robot-pet-card-editor', LitterRobotPetCardEditor);

customCards?.push(
  {
    type: 'litter-robot-card',
    name: 'Litter-Robot Card',
    description:
      'A card for Litter Robot / Whisker devices with visual status.',
    preview: true,
    documentationURL: 'https://github.com/sitapix/litter-robot-card',
    getEntitySuggestion,
  },
  {
    type: 'litter-robot-pet-card',
    name: 'Litter-Robot Pet Card',
    description: 'A card for the cats using your Litter Robots.',
    preview: true,
    documentationURL: 'https://github.com/sitapix/litter-robot-card',
    getEntitySuggestion: getPetEntitySuggestion,
  },
);

console.info(`%c🐱 litter-robot-card - ${version}`, 'color: #CFC493;');
