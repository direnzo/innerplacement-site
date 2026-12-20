// Aviso sazonal de recesso (src/components/AvisoRecesso.astro). Para o próximo ano, trocar a data.
// Último instante em que o aviso aparece: fim do dia 05/01, horário de Brasília.
export const RECESSO_ATE = '2027-01-06T00:00:00-03:00';
export const recessoAtivo = (agora = new Date()) => agora < new Date(RECESSO_ATE);
