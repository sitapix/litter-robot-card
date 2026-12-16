import { LitterRobotPetStates } from './pet-list';
import { PetWeek } from './week';

export { LitterRobotPetStates, visitsToday } from './pet-list';

customElements.define('litter-robot-pet-week', PetWeek);
customElements.define('litter-robot-pet-states', LitterRobotPetStates);

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-pet-states': LitterRobotPetStates;
    'litter-robot-pet-week': PetWeek;
  }
}
