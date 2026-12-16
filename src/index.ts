import { LitterRobotPetCard } from '@cards/pet/card';
import { LitterRobotCard } from '@cards/robot/card';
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
customElements.define('litter-robot-pet-card', LitterRobotPetCard);

customCards?.push(
  {
    type: 'litter-robot-card',
    name: 'Litter-Robot Card',
    description:
      'Shows status, levels and controls for one or more Litter-Robots.',
    preview: true,
    documentationURL:
      'https://sitapix.github.io/litter-robot-card/CONFIGURATION/',
    getEntitySuggestion,
  },
  {
    type: 'litter-robot-pet-card',
    name: 'Litter-Robot Pet Card',
    description: 'Shows your cats’ visits and weight.',
    preview: true,
    documentationURL:
      'https://sitapix.github.io/litter-robot-card/configuration/PET-CARD/',
    getEntitySuggestion: getPetEntitySuggestion,
  },
);

console.info(`%c🐱 litter-robot-card - ${version}`, 'color: #CFC493;');
