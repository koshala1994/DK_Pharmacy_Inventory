import FestiveCanvas from './FestiveCanvas'
import SantaFlyBy from './SantaFlyBy'
import { Bells, Snowman } from './XmasCorners'
import { Koha, Oil_Lamp } from './NewyearConer'
import { BoBranch, BuddhaBg, Stupa } from './VesakCorners'
import SpecialDay, { getActiveSpecial } from './SpecialDay'
import WitchFlyBy from './WitchFlyBy'
import {
  SNOW, SANTA, BELLS, SNOWMAN, KEVUM_KOKIS, KOHA, OIL_LAMP,
  LANTERNS, BO_BRANCH, BUDDHA_BG, STUPA, WITCH, GHOSTS, PUMPKIN,
  MONTHS, IGNORE_MONTH,
} from './festiveConfig'

export default function Festive() {
  const m = new Date().getMonth()
  const now = (month) => IGNORE_MONTH || m === month
  const special = getActiveSpecial()

  return (
    <>
      {SNOW && now(MONTHS.snow) && <FestiveCanvas season="snow" />}
      {SANTA && now(MONTHS.santa) && <SantaFlyBy />}
      {KEVUM_KOKIS && now(MONTHS.kevumKokis) && <FestiveCanvas season="newyear" />}
      {LANTERNS && now(MONTHS.lanterns) && <FestiveCanvas season="vesak" />}
      {GHOSTS && now(MONTHS.ghosts) && <FestiveCanvas season="halloween" />}
      {WITCH && now(MONTHS.witch) && <WitchFlyBy />}

      {!special && BELLS && now(MONTHS.bells) && <Bells />}
      {!special && SNOWMAN && now(MONTHS.snowman) && <Snowman />}
      {!special && KOHA && now(MONTHS.koha) && <Koha />}
      {!special && OIL_LAMP && now(MONTHS.oilLamp) && <Oil_Lamp />}
      {!special && BO_BRANCH && now(MONTHS.boBranch) && <BoBranch />}
      {!special && BUDDHA_BG && now(MONTHS.buddhaBg) && <BuddhaBg />}
      {!special && STUPA && now(MONTHS.stupa) && <Stupa />}
      {!special && PUMPKIN && now(MONTHS.pumpkin) && <Pumpkin />}

      <SpecialDay special={special} />
    </>
  )
}