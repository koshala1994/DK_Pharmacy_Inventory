// ========= FESTIVE EFFECTS: hama ekakma source code eken on/off =========
// true  = on (eka eke maasaya awama pennanawa)
// false = off (maasaya awath pennanne naha)
export const SNOW         = true   // December: snow
export const SANTA        = true   // December: Santa page eka hamathanaka yanawa
export const BELLS        = true   // December: top-right bells gif
export const SNOWMAN      = true   // December: tleft-bottom Snowman
export const KEVUM_KOKIS  = false  // April: kevum + kokis watenawa
export const KOHA         = false   // April: top-right koha gif (new year)
export const BO_BRANCH    = false   // May: top-right bo-leaf gif
export const BUDDHA_BG    = false   // May: bottom-right Buddha background
export const STUPA        = false   // May: left-bottom stupa
export const LANTERNS     = false   // May: lanterns udata yanawa

// Maasa (0 = Jan ... 11 = Dec)
export const MONTHS = {
  snow: 11,
  santa: 11,
  bells: 11,
  snowman: 11,
  kevumKokis: 3,
  koha: 3,
  boBranch: 4, 
  buddhaBg: 4, 
  stupa: 4,
  lanterns: 4,
}

// Testing: true karoth maasaya balanne naha, true wela thiyena ewa hama welawema pennanawa
export const IGNORE_MONTH = true