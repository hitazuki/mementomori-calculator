import superbiaElfriede from './superbiaElfriede.js'
import lamis from './lamis.js'
import winterTillie from './winterTillie.js'
import florence from './florence.js'
import fenrir from './fenrir.js'
import luke from './luke.js'
import merlyn from './merlyn.js'
import mertillier from './mertillier.js'
import rustica from './rustica.js'
import artoria from './artoria.js'
import liberia from './liberia.js'
import springShizu from './springShizu.js'
import morgana from './morgana.js'
import lucille from './lucille.js'
import frack from './frack.js'
import guinevere from './guinevere.js'
import liebes from './liebes.js'
import mifri from './mifri.js'
import popri from './popri.js'
import cattleyya from './cattleyya.js'
import merlan from './merlan.js'
import tama from './tama.js'
import mowano from './mowano.js'
import carol from './carol.js'
import asahi from './asahi.js'
import milla from './milla.js'
import eidene from './eidene.js'
import pola from './pola.js'
import yildiz from './yildiz.js'
import winterStella from './winterStella.js'
import aishe from './aishe.js'
import lilicotte from './lilicotte.js'
import cordie from './cordie.js'
import summerSabrina from './summerSabrina.js'
import regina from './regina.js'
import flowerNatasha from './flowerNatasha.js'
import candyCerberus from './candyCerberus.js'
import witchPaladia from './witchPaladia.js'
import witchIllya from './witchIllya.js'
import lunalynn from './lunalynn.js'
import armstrong from './armstrong.js'
import valeriede from './valeriede.js'
import aa from './aa.js'
import sivi from './sivi.js'
import eirene from './eirene.js'
import shiloh from './shiloh.js'
import matilda from './matilda.js'
import warmMemorySoltina from './warmMemorySoltina.js'
import artie from './artie.js'
import twilightFlorence from './twilightFlorence.js'
import apostleRosalie from './apostleRosalie.js'
import goldenArtoria from './goldenArtoria.js'
import twilightFortina from './twilightFortina.js'
import holyLanceAlexandra from './holyLanceAlexandra.js'
import { RAID_JOB_FLAGS } from '../shared.js'

export const RAID_TABLE_CHARACTER_IDS = Object.freeze({
  FLORENCE: 8,
  FENRIR: 7,
  LUKE: 30,
  MERLYN: 26,
  MERTILLIER: 29,
  RUSTICA: 113,
  ARTORIA: 93,
  LIBERIA: 128,
  SPRING_SHIZU: 112,
  MORGANA: 75,
  LUCILLE: 89,
  FRACK: 122,
  GUINEVERE: 148,
  LIEBES: 102,
  MIFRI: 126,
  POPRI: 115,
  CATTLEYYA: 90,
  MERLAN: 135,
  TAMA: 81,
  MOWANO: 100,
  CAROL: 40,
  ASAHI: 78,
  MILLA: 80,
  EIDENE: 92,
  POLA: 114,
  YILDIZ: 124,
  WINTER_STELLA: 132,
  AISHE: 130,
  LILICOTTE: 99,
  CORDIE: 27,
  SUMMER_SABRINA: 70,
  REGINA: 137,
  FLOWER_NATASHA: 105,
  CANDY_CERBERUS: 129,
  WITCH_PALADIA: 63,
  WITCH_ILLYA: 61,
  LUNALYNN: 46,
  ARMSTRONG: 50,
  VALERIEDE: 47,
  AA: 48,
  SIVI: 52,
  EIRENE: 109,
  SHILOH: 153,
  MATILDA: 85,
  WARM_MEMORY_SOLTINA: 107,
  ARTIE: 58,
  TWILIGHT_FLORENCE: 150,
  APOSTLE_ROSALIE: 88,
  GOLDEN_ARTORIA: 154,
  TWILIGHT_FORTINA: 151,
  HOLY_LANCE_ALEXANDRA: 155,
  SUPERBIA_ELFRIEDE: 156,
  LAMIS: 157,
  WINTER_TILLIE: 158,
})

export const RAID_TABLE_ROSTER = Object.freeze([
  RAID_TABLE_CHARACTER_IDS.FLORENCE,
  RAID_TABLE_CHARACTER_IDS.FENRIR,
  RAID_TABLE_CHARACTER_IDS.LUKE,
  RAID_TABLE_CHARACTER_IDS.MERLYN,
  RAID_TABLE_CHARACTER_IDS.MERTILLIER,
  RAID_TABLE_CHARACTER_IDS.RUSTICA,
  RAID_TABLE_CHARACTER_IDS.ARTORIA,
  RAID_TABLE_CHARACTER_IDS.LIBERIA,
  RAID_TABLE_CHARACTER_IDS.SPRING_SHIZU,
  RAID_TABLE_CHARACTER_IDS.MORGANA,
  RAID_TABLE_CHARACTER_IDS.LUCILLE,
  RAID_TABLE_CHARACTER_IDS.FRACK,
  RAID_TABLE_CHARACTER_IDS.GUINEVERE,
  RAID_TABLE_CHARACTER_IDS.LIEBES,
  RAID_TABLE_CHARACTER_IDS.MIFRI,
  RAID_TABLE_CHARACTER_IDS.POPRI,
  RAID_TABLE_CHARACTER_IDS.CATTLEYYA,
  RAID_TABLE_CHARACTER_IDS.MERLAN,
  RAID_TABLE_CHARACTER_IDS.TAMA,
  RAID_TABLE_CHARACTER_IDS.MOWANO,
  RAID_TABLE_CHARACTER_IDS.CAROL,
  RAID_TABLE_CHARACTER_IDS.ASAHI,
  RAID_TABLE_CHARACTER_IDS.MILLA,
  RAID_TABLE_CHARACTER_IDS.EIDENE,
  RAID_TABLE_CHARACTER_IDS.POLA,
  RAID_TABLE_CHARACTER_IDS.YILDIZ,
  RAID_TABLE_CHARACTER_IDS.WINTER_STELLA,
  RAID_TABLE_CHARACTER_IDS.AISHE,
  RAID_TABLE_CHARACTER_IDS.LILICOTTE,
  RAID_TABLE_CHARACTER_IDS.CORDIE,
  RAID_TABLE_CHARACTER_IDS.SUMMER_SABRINA,
  RAID_TABLE_CHARACTER_IDS.REGINA,
  RAID_TABLE_CHARACTER_IDS.FLOWER_NATASHA,
  RAID_TABLE_CHARACTER_IDS.CANDY_CERBERUS,
  RAID_TABLE_CHARACTER_IDS.WITCH_PALADIA,
  RAID_TABLE_CHARACTER_IDS.WITCH_ILLYA,
  RAID_TABLE_CHARACTER_IDS.LUNALYNN,
  RAID_TABLE_CHARACTER_IDS.ARMSTRONG,
  RAID_TABLE_CHARACTER_IDS.VALERIEDE,
  RAID_TABLE_CHARACTER_IDS.AA,
  RAID_TABLE_CHARACTER_IDS.SIVI,
  RAID_TABLE_CHARACTER_IDS.EIRENE,
  RAID_TABLE_CHARACTER_IDS.SHILOH,
  RAID_TABLE_CHARACTER_IDS.MATILDA,
  RAID_TABLE_CHARACTER_IDS.WARM_MEMORY_SOLTINA,
  RAID_TABLE_CHARACTER_IDS.ARTIE,
  RAID_TABLE_CHARACTER_IDS.TWILIGHT_FLORENCE,
  RAID_TABLE_CHARACTER_IDS.APOSTLE_ROSALIE,
  RAID_TABLE_CHARACTER_IDS.GOLDEN_ARTORIA,
  RAID_TABLE_CHARACTER_IDS.TWILIGHT_FORTINA,
  RAID_TABLE_CHARACTER_IDS.HOLY_LANCE_ALEXANDRA,
  RAID_TABLE_CHARACTER_IDS.SUPERBIA_ELFRIEDE,
  RAID_TABLE_CHARACTER_IDS.LAMIS,
  RAID_TABLE_CHARACTER_IDS.WINTER_TILLIE,
])

export const RAID_TABLE_CHARACTER_JOB_FLAGS = Object.freeze({
  8: RAID_JOB_FLAGS.WARRIOR,
  7: RAID_JOB_FLAGS.MAGE,
  30: RAID_JOB_FLAGS.WARRIOR,
  26: RAID_JOB_FLAGS.MAGE,
  29: RAID_JOB_FLAGS.MAGE,
  113: RAID_JOB_FLAGS.WARRIOR,
  93: RAID_JOB_FLAGS.WARRIOR,
  128: RAID_JOB_FLAGS.SNIPER,
  112: RAID_JOB_FLAGS.WARRIOR,
  75: RAID_JOB_FLAGS.MAGE,
  89: RAID_JOB_FLAGS.WARRIOR,
  122: RAID_JOB_FLAGS.SNIPER,
  148: RAID_JOB_FLAGS.SNIPER,
  102: RAID_JOB_FLAGS.WARRIOR,
  126: RAID_JOB_FLAGS.MAGE,
  115: RAID_JOB_FLAGS.SNIPER,
  90: RAID_JOB_FLAGS.WARRIOR,
  135: RAID_JOB_FLAGS.MAGE,
  81: RAID_JOB_FLAGS.SNIPER,
  100: RAID_JOB_FLAGS.SNIPER,
  40: RAID_JOB_FLAGS.MAGE,
  78: RAID_JOB_FLAGS.SNIPER,
  80: RAID_JOB_FLAGS.MAGE,
  92: RAID_JOB_FLAGS.MAGE,
  114: RAID_JOB_FLAGS.SNIPER,
  124: RAID_JOB_FLAGS.WARRIOR,
  132: RAID_JOB_FLAGS.MAGE,
  130: RAID_JOB_FLAGS.SNIPER,
  99: RAID_JOB_FLAGS.SNIPER,
  27: RAID_JOB_FLAGS.SNIPER,
  70: RAID_JOB_FLAGS.WARRIOR,
  137: RAID_JOB_FLAGS.SNIPER,
  105: RAID_JOB_FLAGS.SNIPER,
  129: RAID_JOB_FLAGS.MAGE,
  63: RAID_JOB_FLAGS.SNIPER,
  61: RAID_JOB_FLAGS.WARRIOR,
  46: RAID_JOB_FLAGS.MAGE,
  50: RAID_JOB_FLAGS.SNIPER,
  47: RAID_JOB_FLAGS.WARRIOR,
  48: RAID_JOB_FLAGS.MAGE,
  52: RAID_JOB_FLAGS.WARRIOR,
  109: RAID_JOB_FLAGS.SNIPER,
  153: RAID_JOB_FLAGS.SNIPER,
  85: RAID_JOB_FLAGS.MAGE,
  107: RAID_JOB_FLAGS.WARRIOR,
  58: RAID_JOB_FLAGS.MAGE,
  150: RAID_JOB_FLAGS.WARRIOR,
  88: RAID_JOB_FLAGS.MAGE,
  154: RAID_JOB_FLAGS.WARRIOR,
  151: RAID_JOB_FLAGS.SNIPER,
  155: RAID_JOB_FLAGS.WARRIOR,
  156: RAID_JOB_FLAGS.WARRIOR,
  157: RAID_JOB_FLAGS.MAGE,
  158: RAID_JOB_FLAGS.MAGE,
})

const definitions = [florence, fenrir, luke, merlyn, mertillier, rustica, artoria, liberia, springShizu, morgana, lucille, frack, guinevere, liebes, mifri, popri, cattleyya, merlan, tama, mowano, carol, asahi, milla, eidene, pola, yildiz, winterStella, aishe, lilicotte, cordie, summerSabrina, regina, flowerNatasha, candyCerberus, witchPaladia, witchIllya, lunalynn, armstrong, valeriede, aa, sivi, eirene, shiloh, matilda, warmMemorySoltina, artie, twilightFlorence, apostleRosalie, goldenArtoria, twilightFortina, holyLanceAlexandra, superbiaElfriede, lamis, winterTillie]
export const RAID_TABLE_CHARACTERS = Object.freeze(Object.fromEntries(definitions.map(character => [character.id, Object.freeze({
  ...character,
  jobFlags: RAID_TABLE_CHARACTER_JOB_FLAGS[character.id],
})])))
