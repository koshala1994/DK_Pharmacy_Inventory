import FestiveCanvas from './FestiveCanvas'
import SantaFlyBy from './SantaFlyBy'
import { Koha } from './NewyearConer'   
import { Bells, Snowman } from './XmasCorners'
import { BoBranch, BuddhaBg, Stupa } from './VesakCorners'
import { SNOW, SANTA,BELLS,SNOWMAN, KEVUM_KOKIS, KOHA, LANTERNS, BO_BRANCH, BUDDHA_BG, STUPA, MONTHS, IGNORE_MONTH,
} from './festiveConfig'

export default function Festive() {
  const m = new Date().getMonth()
  const now = (month) => IGNORE_MONTH || m === month

  return (
    <>
      {SNOW && now(MONTHS.snow) && <FestiveCanvas season="snow" />}
      {SANTA && now(MONTHS.santa) && <SantaFlyBy />}
      {BELLS && now(MONTHS.bells) && <Bells />}
      {SNOWMAN && now(MONTHS.snowman) && <Snowman />}
      {KEVUM_KOKIS && now(MONTHS.kevumKokis) && <FestiveCanvas season="newyear" />}
      {KOHA && now(MONTHS.koha) && <Koha />}
      {LANTERNS && now(MONTHS.lanterns) && <FestiveCanvas season="vesak" />}
      {BO_BRANCH && now(MONTHS.boBranch) && <BoBranch />}
      {STUPA && now(MONTHS.stupa) && <Stupa />}
      {BUDDHA_BG && now(MONTHS.buddhaBg) && <BuddhaBg />}
    </>
  )
}