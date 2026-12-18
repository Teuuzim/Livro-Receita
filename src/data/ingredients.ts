import { normalize } from '../lib/normalize'
import type { Section } from '../types'

export interface IngredientEntry {
  name: string
  section: Section
  aliases: string[]
  group?: string
}

function e(
  name: string,
  section: Section,
  aliases: string[] = [],
  group?: string,
): IngredientEntry {
  return group ? { name, section, aliases, group } : { name, section, aliases }
}

const carne = 'carne'
const legume = 'legume'
const fruta = 'fruta'
const laticinio = 'laticinio'

/** Everyday ingredients, sorted by section then name. */
export const INGREDIENTS: IngredientEntry[] = [
  // acougue
  e('bacon', 'acougue', ['toucinho'], carne),
  e('bife', 'acougue', ['bifes de boi'], carne),
  e('calabresa', 'acougue', [], carne),
  e('camarão', 'acougue', ['camarões'], carne),
  e('carne moída', 'acougue', ['moída', 'carne de panela moída'], carne),
  e('carne seca', 'acougue', ['charque', 'jabá'], carne),
  e('costela', 'acougue', [], carne),
  e('coxa de frango', 'acougue', ['sobrecoxa', 'coxa', 'sobrecoxa de frango'], carne),
  e('fígado', 'acougue', [], carne),
  e('filé de frango', 'acougue', ['filé'], carne),
  e('frango', 'acougue', ['galinha'], carne),
  e('hambúrguer', 'acougue', [], carne),
  e('linguiça', 'acougue', ['paio'], carne),
  e('lombo', 'acougue', ['lombo de porco', 'porco'], carne),
  e('peito de frango', 'acougue', [], carne),
  e('peixe', 'acougue', ['filé de peixe', 'tilápia', 'salmão', 'merluza'], carne),
  e('picanha', 'acougue', [], carne),
  e('salsicha', 'acougue', [], carne),

  // hortifruti
  e('abacate', 'hortifruti', [], fruta),
  e('abacaxi', 'hortifruti', [], fruta),
  e('abóbora', 'hortifruti', ['moranga', 'jerimum'], legume),
  e('abobrinha', 'hortifruti', [], legume),
  e('alface', 'hortifruti', []),
  e('alho', 'hortifruti', ['dente de alho', 'dentes de alho']),
  e('banana', 'hortifruti', [], fruta),
  e('batata', 'hortifruti', [], legume),
  e('batata-doce', 'hortifruti', ['batata doce'], legume),
  e('berinjela', 'hortifruti', [], legume),
  e('beterraba', 'hortifruti', [], legume),
  e('brócolis', 'hortifruti', [], legume),
  e('cebola', 'hortifruti', []),
  e('cebolinha', 'hortifruti', ['cheiro-verde', 'cheiro verde']),
  e('cenoura', 'hortifruti', [], legume),
  e('chuchu', 'hortifruti', [], legume),
  e('coco', 'hortifruti', ['coco fresco'], fruta),
  e('coentro', 'hortifruti', []),
  e('couve', 'hortifruti', [], legume),
  e('couve-flor', 'hortifruti', ['couve flor'], legume),
  e('espinafre', 'hortifruti', [], legume),
  e('gengibre', 'hortifruti', []),
  e('goiaba', 'hortifruti', [], fruta),
  e('inhame', 'hortifruti', [], legume),
  e('jiló', 'hortifruti', [], legume),
  e('laranja', 'hortifruti', [], fruta),
  e('limão', 'hortifruti', ['limões', 'limao siciliano'], fruta),
  e('maçã', 'hortifruti', ['maçãs'], fruta),
  e('mamão', 'hortifruti', ['mamões', 'papaia'], fruta),
  e('mandioca', 'hortifruti', ['aipim', 'macaxeira'], legume),
  e('manga', 'hortifruti', [], fruta),
  e('maracujá', 'hortifruti', [], fruta),
  e('melancia', 'hortifruti', [], fruta),
  e('melão', 'hortifruti', ['melões'], fruta),
  e('mexerica', 'hortifruti', ['tangerina', 'bergamota', 'ponkan'], fruta),
  e('morango', 'hortifruti', [], fruta),
  e('pepino', 'hortifruti', [], legume),
  e('pera', 'hortifruti', [], fruta),
  e('pimentão', 'hortifruti', ['pimentões'], legume),
  e('quiabo', 'hortifruti', [], legume),
  e('repolho', 'hortifruti', [], legume),
  e('rúcula', 'hortifruti', []),
  e('salsa', 'hortifruti', ['salsinha']),
  e('tomate', 'hortifruti', [], legume),
  e('uva', 'hortifruti', [], fruta),
  e('vagem', 'hortifruti', ['vagens'], legume),

  // laticinios
  e('cream cheese', 'laticinios', [], laticinio),
  e('creme de leite', 'laticinios', ['nata'], laticinio),
  e('iogurte', 'laticinios', ['iogurt'], laticinio),
  e('leite', 'laticinios', ['leite integral', 'leite desnatado'], laticinio),
  e('leite condensado', 'laticinios', [], laticinio),
  e('leite em pó', 'laticinios', [], laticinio),
  e('manteiga', 'laticinios', [], laticinio),
  e('margarina', 'laticinios', [], laticinio),
  e('mortadela', 'laticinios', []),
  e('mussarela', 'laticinios', ['muçarela', 'mozarela', 'mozzarella'], laticinio),
  e('ovo', 'laticinios', ['ovos de galinha']),
  e('parmesão', 'laticinios', ['parmesões', 'queijo parmesão'], laticinio),
  e('presunto', 'laticinios', []),
  e('queijo', 'laticinios', ['queijo prato', 'queijo minas'], laticinio),
  e('queijo coalho', 'laticinios', [], laticinio),
  e('queijo ralado', 'laticinios', [], laticinio),
  e('requeijão', 'laticinios', ['requeijões', 'catupiry'], laticinio),
  e('ricota', 'laticinios', ['ricotta'], laticinio),

  // limpeza
  e('água sanitária', 'limpeza', ['cloro']),
  e('álcool', 'limpeza', ['álcool em gel']),
  e('amaciante', 'limpeza', []),
  e('desinfetante', 'limpeza', []),
  e('detergente', 'limpeza', ['lava-louças', 'lava louças']),
  e('esponja', 'limpeza', ['bucha']),
  e('papel higiênico', 'limpeza', []),
  e('papel toalha', 'limpeza', []),
  e('sabão', 'limpeza', ['sabões', 'sabão em barra']),
  e('sabão em pó', 'limpeza', ['sabão líquido']),
  e('saco de lixo', 'limpeza', ['sacos de lixo']),

  // mercearia
  e('açúcar', 'mercearia', ['açúcar refinado', 'açúcar cristal']),
  e('açúcar mascavo', 'mercearia', []),
  e('água', 'mercearia', ['água mineral', 'água com gás']),
  e('amendoim', 'mercearia', []),
  e('amido de milho', 'mercearia', ['maisena', 'maizena']),
  e('arroz', 'mercearia', ['arroz branco', 'arroz integral']),
  e('atum', 'mercearia', ['lata de atum']),
  e('aveia', 'mercearia', ['flocos de aveia']),
  e('azeite', 'mercearia', ['azeite de oliva']),
  e('azeitona', 'mercearia', []),
  e('biscoito', 'mercearia', ['bolacha', 'bolachas']),
  e('café', 'mercearia', ['pó de café', 'cafe em po']),
  e('caldo de galinha', 'mercearia', ['caldo', 'caldo de carne', 'tablete de caldo']),
  e('canela', 'mercearia', ['canela em pó', 'canela em pau']),
  e('castanha', 'mercearia', ['castanha-do-pará', 'castanha de caju', 'nozes']),
  e('chocolate', 'mercearia', ['barra de chocolate', 'chocolate meio amargo']),
  e('chocolate em pó', 'mercearia', ['achocolatado', 'cacau em pó', 'cacau']),
  e('colorau', 'mercearia', ['urucum']),
  e('cominho', 'mercearia', []),
  e('cuscuz', 'mercearia', ['flocão']),
  e('ervilha', 'mercearia', ['ervilha em lata']),
  e('extrato de tomate', 'mercearia', ['massa de tomate', 'polpa de tomate']),
  e('farinha de mandioca', 'mercearia', ['farinha', 'farofa pronta']),
  e('farinha de rosca', 'mercearia', ['panko']),
  e('farinha de trigo', 'mercearia', []),
  e('feijão', 'mercearia', ['feijões', 'feijão carioca']),
  e('feijão preto', 'mercearia', []),
  e('fermento', 'mercearia', ['fermento em pó', 'fermento biológico']),
  e('fubá', 'mercearia', ['farinha de milho']),
  e('gelatina', 'mercearia', []),
  e('goiabada', 'mercearia', []),
  e('grão-de-bico', 'mercearia', ['grão de bico']),
  e('ketchup', 'mercearia', ['catchup']),
  e('leite de coco', 'mercearia', []),
  e('lentilha', 'mercearia', []),
  e('louro', 'mercearia', ['folha de louro', 'folhas de louro']),
  e('macarrão', 'mercearia', ['macarrões', 'massa', 'espaguete', 'macarrão instantâneo']),
  e('maionese', 'mercearia', []),
  e('mel', 'mercearia', ['méis']),
  e('milho', 'mercearia', ['milho verde', 'milho em lata', 'milho de pipoca']),
  e('molho de tomate', 'mercearia', ['molho pronto', 'sachê de molho']),
  e('mostarda', 'mercearia', []),
  e('noz-moscada', 'mercearia', ['noz moscada']),
  e('óleo', 'mercearia', ['óleo de soja', 'óleo de cozinha']),
  e('orégano', 'mercearia', []),
  e('pão', 'mercearia', ['pães', 'pão francês', 'pãozinho', 'pão de forma']),
  e('pimenta-do-reino', 'mercearia', ['pimenta do reino', 'pimenta']),
  e('polvilho', 'mercearia', ['polvilho doce', 'polvilho azedo']),
  e('refrigerante', 'mercearia', ['guaraná', 'coca-cola']),
  e('sal', 'mercearia', ['sal grosso']),
  e('sardinha', 'mercearia', ['lata de sardinha']),
  e('suco de maracujá', 'mercearia', ['polpa de maracujá', 'suco', 'polpa de fruta']),
  e('tapioca', 'mercearia', ['goma de tapioca']),
  e('uva-passa', 'mercearia', ['uva passa', 'passas']),
  e('vinagre', 'mercearia', ['vinagre de maçã', 'vinagre de álcool']),

  // outros
  e('fósforo', 'outros', ['fósforos']),
  e('guardanapo', 'outros', []),
  e('papel alumínio', 'outros', ['alumínio']),
  e('pasta de dente', 'outros', ['creme dental']),
  e('pilha', 'outros', ['bateria']),
  e('sabonete', 'outros', []),
  e('shampoo', 'outros', ['xampu', 'condicionador']),
  e('vela', 'outros', ['velas']),
]

/** Entries standing for a whole group ("tenho carnes", "tem legumes"). */
export const GROUPS: IngredientEntry[] = [
  e('carne', 'acougue', ['carnes', 'proteína']),
  e('fruta', 'hortifruti', ['frutas']),
  e('laticinio', 'laticinios', ['frios']),
  e('legume', 'hortifruti', ['legumes', 'verdura', 'verduras']),
]

const BY_TEXT = new Map<string, IngredientEntry>()
for (const entry of [...INGREDIENTS, ...GROUPS]) {
  for (const text of [entry.name, ...entry.aliases]) {
    BY_TEXT.set(normalize(text), entry)
  }
}

/**
 * Exact match on a name or alias (accents and capitals ignored). If there is
 * none, a plural written with a trailing "s" or "es" falls back to the singular.
 */
export function findIngredient(text: string): IngredientEntry | undefined {
  const key = normalize(text)
  if (!key) return undefined
  const exact = BY_TEXT.get(key)
  if (exact) return exact
  if (key.length > 3 && key.endsWith('es')) {
    const found = BY_TEXT.get(key.slice(0, -1)) ?? BY_TEXT.get(key.slice(0, -2))
    if (found) return found
  }
  if (key.length > 2 && key.endsWith('s')) return BY_TEXT.get(key.slice(0, -1))
  return undefined
}

export function canonicalName(text: string): string | undefined {
  return findIngredient(text)?.name
}

export function groupOf(name: string): string | undefined {
  return findIngredient(name)?.group
}
