// Tudo que tem nome, preço ou alvo mora aqui. Mexer no equilíbrio do app é mexer neste arquivo.

export const DAILY_GOALS = [
  { min: 30, name: 'Firme' },
  { min: 45, name: 'Intenso' },
  { min: 60, name: 'Feroz' },
  { min: 90, name: 'Lendário' },
  { min: 120, name: 'Absurdo' },
];

export const RULES = {
  minMinutes: 10,
  maxMinutes: 180,
  stepMinutes: 5,
  graceSec: 30,          // cancelar antes disso não seca a árvore
  pauseBudgetSec: 300,   // pausa total por sessão
  strictLeaveSec: 15,    // foco total: tempo fora do app antes de secar
  strictFactor: 1.5,
  boostFactor: 2,
  boostSessions: 3,
  maxFreezes: 2,
  dayLeaves: 20,
  dayDiamonds: 1,
  longBonus: [[120, 60], [90, 35], [60, 15]],
};

export const SPECIES = [
  { id: 'carvalho', name: 'Carvalho', price: 0 },
  { id: 'pinheiro', name: 'Pinheiro', price: 400, coin: 'leaves' },
  { id: 'ipe', name: 'Ipê-amarelo', price: 700, coin: 'leaves' },
  { id: 'cerejeira', name: 'Cerejeira', price: 1000, coin: 'leaves' },
  { id: 'bordo', name: 'Bordo', price: 1400, coin: 'leaves' },
  { id: 'jabuticabeira', name: 'Jabuticabeira', price: 1900, coin: 'leaves' },
  { id: 'araucaria', name: 'Araucária', price: 80, coin: 'diamonds' },
  { id: 'jacaranda', name: 'Jacarandá', price: 120, coin: 'diamonds' },
  { id: 'salgueiro', name: 'Salgueiro', price: 160, coin: 'diamonds' },
  { id: 'buriti', name: 'Buriti', price: 220, coin: 'diamonds', hours: 50 },
  { id: 'baoba', name: 'Baobá', price: 350, coin: 'diamonds', hours: 150 },
  { id: 'lunar', name: 'Árvore da Lua', price: 900, coin: 'diamonds', hours: 365 },
];

export const PACKS = [
  { id: 'pack-5', art: 'diamond-few', diamonds: 5, price: 150 },
  { id: 'pack-25', art: 'diamond-bag', diamonds: 25, price: 650 },
  { id: 'pack-100', art: 'diamond-chest', diamonds: 100, price: 2300 },
];

export const ITEMS = {
  freeze: { id: 'freeze', art: 'freeze', name: 'Bloqueio de ofensiva', text: 'Salva a chama num dia sem leitura.', price: 350, coin: 'leaves' },
  boost: { id: 'boost', art: 'leaf-pile', name: 'Adubo', text: 'Folhas em dobro nas próximas 3 sessões.', price: 10, coin: 'diamonds' },
};

// Cores da chama: f1 brasa, f2 externa, f3 média, f4 interna, f5 miolo.
export const FLAMES = [
  { id: 'classica', name: 'Clássica', price: 0, c: ['#C9401C', '#F26B21', '#FF9F2E', '#FFD257', '#FFF1B8'] },
  { id: 'mare', name: 'Maré', price: 40, c: ['#1D4F9B', '#2E7FD6', '#4FB0F0', '#9ADFFF', '#EAFAFF'] },
  { id: 'cereja', name: 'Cereja', price: 60, c: ['#96264F', '#D1457A', '#F2769F', '#FFB3C7', '#FFEAF0'] },
  { id: 'esmeralda', name: 'Esmeralda', price: 60, c: ['#1F6A45', '#339A62', '#5CC486', '#A9E9BD', '#EDFFF0'] },
  { id: 'ametista', name: 'Ametista', price: 90, c: ['#4B2F93', '#7550CC', '#A07FEE', '#CFB9FF', '#F5EEFF'] },
  { id: 'luar', name: 'Luar', price: 250, c: ['#5C6F94', '#8FA6CC', '#BFD0EA', '#E4EEFB', '#FFFFFF'] },
];

export const AVATARS = [
  { id: 'av-book', name: 'Livro aberto', price: 0 },
  { id: 'av-acorn', name: 'Bolota', price: 0 },
  { id: 'av-mushroom', name: 'Cogumelo', price: 20 },
  { id: 'av-tea', name: 'Chá quente', price: 25 },
  { id: 'av-moon', name: 'Noite clara', price: 30 },
  { id: 'av-lantern', name: 'Lampião', price: 40 },
  { id: 'av-feather', name: 'Pena', price: 40 },
  { id: 'av-cabin', name: 'Cabana', price: 60 },
  { id: 'av-key', name: 'Chave antiga', price: 60 },
  { id: 'av-rook', name: 'Torre', price: 90 },
  { id: 'av-crystal', name: 'Cristal', price: 140 },
  { id: 'av-crown', name: 'Coroa de louros', price: 500 },
];

export const FRAMES = [
  { id: 'madeira', name: 'Madeira', price: 0 },
  { id: 'folha', name: 'Musgo', price: 40 },
  { id: 'gelo', name: 'Gelo', price: 90 },
  { id: 'brasa', name: 'Brasa', price: 130 },
  { id: 'ouro', name: 'Ouro', price: 300 },
];

export const BANNERS = [
  { id: 'bn-forest', name: 'Mata noturna', price: 0 },
  { id: 'bn-dawn', name: 'Amanhecer', price: 40 },
  { id: 'bn-autumn', name: 'Outono', price: 50 },
  { id: 'bn-library', name: 'Biblioteca', price: 80 },
  { id: 'bn-board', name: 'Tabuleiro', price: 80 },
  { id: 'bn-aurora', name: 'Aurora', price: 160 },
];

export const STREAK_STAGES = [
  { from: 1, art: 'hero-1', name: 'Faísca' },
  { from: 7, art: 'hero-2', name: 'Chama' },
  { from: 30, art: 'hero-3', name: 'Fogueira' },
  { from: 100, art: 'hero-4', name: 'Farol' },
  { from: 365, art: 'hero-5', name: 'Sol' },
];

export const TIERS = ['Bronze', 'Prata', 'Ouro', 'Rubi', 'Diamante'];

// Jornadas: cinco níveis cada, do difícil ao quase impossível.
export const JOURNEYS = [
  { id: 'streak', art: 'bd-streak', name: 'Chama eterna', unit: ['dia seguido', 'dias seguidos'], at: [7, 30, 100, 365, 1000], pay: [10, 50, 200, 800, 3000] },
  { id: 'hours', art: 'bd-hours', name: 'Mil e uma horas', unit: ['hora lida', 'horas lidas'], at: [25, 100, 300, 600, 1001], pay: [15, 60, 180, 400, 1000] },
  { id: 'trees', art: 'bd-trees', name: 'Mata fechada', unit: ['árvore viva', 'árvores vivas'], at: [50, 200, 500, 1200, 3000], pay: [15, 60, 150, 400, 1200] },
  { id: 'flawless', art: 'bd-flawless', name: 'Sem folha seca', unit: ['sessão sem desistir', 'sessões sem desistir'], at: [20, 60, 150, 400, 1000], pay: [15, 50, 130, 350, 1000] },
  { id: 'long', art: 'bd-long', name: 'Vela acesa', unit: ['sessão de 90 min', 'sessões de 90 min'], at: [5, 25, 100, 300, 800], pay: [15, 60, 200, 500, 1500] },
  { id: 'day', art: 'bd-day', name: 'Dia de cume', unit: ['hora num só dia', 'horas num só dia'], at: [3, 4, 6, 8, 10], pay: [15, 30, 80, 200, 500] },
  { id: 'books', art: 'bd-books', name: 'Torre de livros', unit: ['livro terminado', 'livros terminados'], at: [3, 12, 30, 60, 120], pay: [15, 60, 150, 350, 900] },
  { id: 'dawn', art: 'bd-dawn', name: 'Antes do sol', unit: ['leitura antes das 7h', 'leituras antes das 7h'], at: [7, 30, 100, 200, 365], pay: [15, 60, 180, 400, 900] },
  { id: 'weeks', art: 'bd-weeks', name: 'Semana cheia', unit: ['semana perfeita', 'semanas perfeitas'], at: [2, 8, 26, 52, 104], pay: [15, 60, 200, 500, 1200] },
  { id: 'months', art: 'bd-months', name: 'Lua cheia', unit: ['mês perfeito', 'meses perfeitos'], at: [1, 3, 6, 12, 24], pay: [40, 120, 280, 700, 1800] },
];

// Pactos: aposta contra você. Falhou um dia, perdeu o depósito. Bloqueio não vale.
export const PACTS = [
  { days: 7, stake: 10, prize: 25 },
  { days: 30, stake: 40, prize: 140 },
  { days: 100, stake: 120, prize: 600 },
];

export const RANKS = [
  { hours: 0, name: 'Semente' },
  { hours: 10, name: 'Broto' },
  { hours: 35, name: 'Muda' },
  { hours: 80, name: 'Árvore' },
  { hours: 160, name: 'Bosque' },
  { hours: 320, name: 'Floresta' },
  { hours: 600, name: 'Mata Atlântica' },
  { hours: 1200, name: 'Amazônia' },
];

export const BOOK_COLORS = [
  { id: 'verde', c: ['#4B7A2B', '#6BA03A', '#A3D65C'] },
  { id: 'vinho', c: ['#7A2A45', '#A83C5E', '#DB5C80'] },
  { id: 'azul', c: ['#1D6A9B', '#2E97CC', '#7FD3F5'] },
  { id: 'ocre', c: ['#B87A17', '#E8A72B', '#FFD257'] },
  { id: 'lilas', c: ['#6243A8', '#8A66D6', '#B294F0'] },
  { id: 'tijolo', c: ['#9C3416', '#D2562A', '#FF9F5E'] },
];

// Capas exibidas direto do Open Library (nenhuma imagem é copiada para o app).
export const coverUrl = (id, size = 'M') => `https://covers.openlibrary.org/b/id/${id}-${size}.jpg?default=false`;

export const SHELVES = [['selecao', 'Seleção'], ['poder', 'Persuasão'], ['saber', 'Saber'], ['financas', 'Finanças'], ['habitos', 'Mente']];

export const LIBRARY = [
  { shelf: 'selecao', src: 'ideias', title: 'Ideias para adiar o fim do mundo', author: 'Ailton Krenak', pages: 104, cover: coverUrl(15283162) },
  { shelf: 'selecao', src: 'infinito', title: 'O poder do infinito', author: 'Steven Strogatz', pages: 400, cover: coverUrl(8796821) },
  { shelf: 'selecao', src: 'armas', title: 'As armas da persuasão', author: 'Robert Cialdini', pages: 304, cover: coverUrl(14653926) },
  { shelf: 'selecao', src: 'fbi', title: 'Manual de persuasão do FBI', author: 'Jack Schafer', pages: 272, cover: coverUrl(13067729) },
  { shelf: 'selecao', src: 'principe', title: 'O príncipe', author: 'Maquiavel', pages: 160, cover: coverUrl(15142439) },
  { shelf: 'selecao', src: 'mundo', title: 'A história do mundo para quem tem pressa', author: 'Emma Marriott', pages: 200, cover: coverUrl(12561091) },
  { shelf: 'selecao', src: 'universo', title: 'A história do universo para quem tem pressa', author: 'Colin Stuart', pages: 200, cover: coverUrl(13719944) },
  { shelf: 'poder', src: 'voss', title: 'Negocie como se sua vida dependesse disso', author: 'Chris Voss', pages: 272, cover: coverUrl(8365942) },
  { shelf: 'poder', src: 'corpo', title: 'O que todo corpo fala', author: 'Joe Navarro', pages: 288, cover: coverUrl(8734461) },
  { shelf: 'poder', src: 'amigos', title: 'Como fazer amigos e influenciar pessoas', author: 'Dale Carnegie', pages: 256, cover: coverUrl(14830233) },
  { shelf: 'poder', src: 'poder48', title: 'As 48 leis do poder', author: 'Robert Greene', pages: 464, cover: coverUrl(15277967) },
  { shelf: 'poder', src: 'guerra', title: 'A arte da guerra', author: 'Sun Tzu', pages: 160, cover: coverUrl(15111161) },
  { shelf: 'saber', src: 'sapiens', title: 'Sapiens', author: 'Yuval Noah Harari', pages: 472, cover: coverUrl(14540965) },
  { shelf: 'saber', src: 'tempo', title: 'Uma breve história do tempo', author: 'Stephen Hawking', pages: 256, cover: coverUrl(15131920) },
  { shelf: 'saber', src: 'astro', title: 'Astrofísica para apressados', author: 'Neil deGrasse Tyson', pages: 192, cover: coverUrl(13817606) },
  { shelf: 'saber', src: 'cosmos', title: 'Cosmos', author: 'Carl Sagan', pages: 488, cover: coverUrl(10492586) },
  { shelf: 'saber', src: 'util', title: 'A vida não é útil', author: 'Ailton Krenak', pages: 128, cover: coverUrl(10839723) },
  { shelf: 'financas', src: 'psicofin', title: 'A psicologia financeira', author: 'Morgan Housel', pages: 304, cover: coverUrl(15273670) },
  { shelf: 'financas', src: 'pairico', title: 'Pai rico, pai pobre', author: 'Robert Kiyosaki', pages: 336, cover: coverUrl(15258724) },
  { shelf: 'financas', src: 'babilonia', title: 'O homem mais rico da Babilônia', author: 'George S. Clason', pages: 160, cover: coverUrl(12907574) },
  { shelf: 'financas', src: 'milionaria', title: 'Os segredos da mente milionária', author: 'T. Harv Eker', pages: 176, cover: coverUrl(13876089) },
  { shelf: 'financas', src: 'investidor', title: 'O investidor inteligente', author: 'Benjamin Graham', pages: 672, cover: coverUrl(15258389) },
  { shelf: 'financas', src: 'milhao', title: 'Do mil ao milhão', author: 'Thiago Nigro', pages: 192, cover: coverUrl(9700842) },
  { shelf: 'habitos', src: 'habitos', title: 'Hábitos atômicos', author: 'James Clear', pages: 320, cover: coverUrl(15087154) },
  { shelf: 'habitos', src: 'habito', title: 'O poder do hábito', author: 'Charles Duhigg', pages: 408, cover: coverUrl(9698610) },
  { shelf: 'habitos', src: 'rapido', title: 'Rápido e devagar', author: 'Daniel Kahneman', pages: 608, cover: coverUrl(15120821) },
  { shelf: 'habitos', src: 'mindset', title: 'Mindset', author: 'Carol Dweck', pages: 312, cover: coverUrl(8571819) },
  { shelf: 'habitos', src: 'essencial', title: 'Essencialismo', author: 'Greg McKeown', pages: 272, cover: coverUrl(10401970) },
];
