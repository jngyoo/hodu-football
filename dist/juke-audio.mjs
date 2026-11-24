// Compatibility export for existing isolated callers. Pages share audio.mjs.
import {SoundManager} from './audio.mjs';
export function createJukeAudio(){return new SoundManager();}
