/** The page's own words, in Italian. */
export const words = {
  title: 'Agenda',
  none: 'Non hai ancora appuntamenti.',
  many: (many: number) => (many === 1 ? '1 appuntamento' : `${String(many)} appuntamenti`),
};
