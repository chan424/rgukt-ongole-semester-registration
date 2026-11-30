// Entry bundled into apps-script/Code.gs as the global `Core` (see scripts/build-apps-script.mjs).
export * from './core';
export * from './pdf';
export { LOGO_DATA_URI } from './logo';
import curriculum from '../data/curriculum.json';
export const CURRICULUM = curriculum;
