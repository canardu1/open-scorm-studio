/**
 * Blocco Audio: file audio (anche diverso per lingua) con trascrizione.
 * Stato nel player: { viewed, ended }
 */
import { _ } from '../../shared/ui-i18n.js';

export default {
  type: 'audio',
  label: 'Audio',
  description: 'Con trascrizione',
  scored: false,
  props: {
    src: { kind: 'media', translatable: true, required: true, label: 'File audio', accept: ['mp3', 'm4a', 'aac', 'wav', 'ogg'] },
    title: { kind: 'text', translatable: true, default: '', label: 'Titolo' },
    transcript: { kind: 'richtext', translatable: true, default: '', label: 'Trascrizione' },
    requireFull: { kind: 'boolean', default: false, label: 'Completato solo se ascoltato fino alla fine' }
  },
  isComplete(block, state) {
    return block.requireFull ? Boolean(state?.ended) : Boolean(state?.viewed);
  },
  validate(block, { defaultLanguage }) {
    return block.src?.[defaultLanguage] ? [] : [`src: ${_('manca il file audio nella lingua predefinita ({lang})', { lang: defaultLanguage })}`];
  }
};
