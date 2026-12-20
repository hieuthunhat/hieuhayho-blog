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
  gearA: 'Ruota a · denti xl',
  gearB: 'Denti xvi',
  gearC: 'Denti xxiv',
  temple: 'Tempio tondo · colonne viii · pianta circolare',
  domeHeight: 'Altezza della cupola',
  weight: 'Pondo che move ogni cosa',
  folio: 'F. 7 r.',
  inkwell: 'Calamaio · penna d’oca',
  finis: 'Qui finisce',
  dividers: 'Seste · apertura del passo',
  letter: 'Lettera suggellata',
  deadEnd: 'Via senza uscita',
  laptop: 'Macchina da calcolo · schermo e tastiera',
  tree: 'Albero binario · radice, rami e foglie',
  cursor: 'Proporzione del puntatore',
  mouse: 'Il topo · anatomia della rotella',
  astrolabe: 'Astrolabio della rete · ore xxiv',
  hourglass: 'Clessidra · tempo d’attesa',
  cart: 'Carrello · carro delle merci',
  fortress: 'Pianta di fortezza · il circuito',
  tower: 'Torre a piani · la pila',
  cistern: 'Cisterna dei dati',
} as const;
