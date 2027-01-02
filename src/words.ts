/** The page's own words, in Italian. */
export const words = {
  title: 'Agenda',
  none: 'Non hai ancora appuntamenti.',
  sameTime: 'Alla stessa ora di un altro appuntamento',
  many: (many: number) => (many === 1 ? '1 appuntamento' : `${String(many)} appuntamenti`),
};
