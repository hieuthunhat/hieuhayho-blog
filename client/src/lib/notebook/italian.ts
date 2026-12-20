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
  scale: 'braccia',
  key: 'Il tasto · veduto di sopra',
  braces: 'Graffe · ogni curva sul suo cerchio',
  coin: 'Fiorino · il prezzo',
  winds: 'Rosa dei venti · le vie dei pacchetti',
  rack: 'Armadio dei server',
  hinge: 'La cerniera',
  bastion: 'Il bastione',
  dome: 'La lanterna',
  sand: 'Un granello · un millisecondo',
  wheel: 'La ruota',
  crane: 'La gru · il blocco che sale',
  pipe: 'Il condotto',
  escape: 'Il tasto per uscire',
  seam: 'Cucitura · due fogli, una carta sola',
  needle: 'L’ago e il refe',
  plumb: 'Piombo · la verticale',
  angle: 'Angolo del getto',
  candle: 'La candela · prima luce',
  spectacles: 'Occhiali da leggere',
  book: 'Libro aperto · la storia',
  ratchet: 'Arpione · gira per un verso solo',
  pendulum: 'Pendolo · il battito',
  keyStudy: 'La chiave · l’accesso',
  capra: 'La capra · l’argano e le ruote',
  tackle: 'La taglia · tre girelle',
  picture: 'Il quadro calato alla carta seguente',
  flight: 'Moto del quadro · v tempi',
  sheave: 'La girella',
  grain: 'Il collo della clessidra',
  /** The cord the margin carries from drawing to drawing (sheet-thread.tsx). */
  cord: 'corda',
} as const;

/** What each drawing is called on the cord's note, "corda · macchina — astrolabio". */
export const STAGE_NAME = {
  about: 'macchina',
  seam: 'taglia',
  exp: 'astrolabio',
  work: 'ruota',
  cart: 'carro',
  fortress: 'fortezza',
  stack: 'torre',
  sheet: 'tempio',
  quill: 'calamaio',
  quillRest: 'penna',
  compass: 'seste',
  labyrinth: 'labirinto',
} as const;
