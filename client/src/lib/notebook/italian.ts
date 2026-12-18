// Decorative Italian for the notebook drawings (spec 2026-12-19: real info stays English,
// background text is real Italian written for this site). Never used for the owner's info.

/** Mirror-written paragraph, read word by word into the text blocks. */
export const MIRROR_TEXT = (
  'Ogni ruota dentata muove la sua compagna in verso contrario, e quanto è minore tanto più veloce gira. ' +
  'La forza del peso P discende per la corda e si fa moto nella ruota a, che la porge alla b, e questa alla c. ' +
  'Così è il codice: ogni parte serve l’altra, e nessuna basta a sé sola. Misura due volte, scrivi una.'
).split(' ');

/** Notes written around the drawings. */
export const NOTES = {
  firstCircle: 'primo cerchio · centro a',
  gearA: 'ruota a · denti xl',
  gearB: 'denti xvi',
  gearC: 'denti xxiv',
  temple: 'tempio tondo · colonne viii · pianta circolare',
  domeHeight: 'altezza della cupola',
  weight: 'pondo che move ogni cosa',
  folio: 'f. 7 r.',
} as const;
