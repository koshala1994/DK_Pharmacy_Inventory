// ========= FESTIVE EFFECTS: hama ekakma source code eken on/off =========
// true  = on (eka eke maasaya awama pennanawa)
// false = off (maasaya awath pennanne naha)
export const SNOW         = true   // December: snow
export const SANTA        = true   // December: Santa page eka hamathanaka yanawa
export const BELLS        = true   // December: top-right bells gif
export const SNOWMAN      = true   // December: tleft-bottom Snowman
export const KEVUM_KOKIS  = true  // April: kevum + kokis watenawa
export const KOHA         = true   // April: top-right koha gif (new year)
export const OIL_LAMP     = true   // April: tleft-bottom Oil Lamp
export const BO_BRANCH    = true   // May: top-right bo-leaf gif
export const BUDDHA_BG    = true   // May: bottom-right Buddha background
export const STUPA        = true   // May: left-bottom stupa
export const LANTERNS     = true   // May: lanterns udata yanawa
export const WITCH        = true   // October: witch page eka hamathanaka yanawa
export const GHOSTS       = true   // October: buthayo yatin udata yanawa
export const PUMPKIN      = true   // October: bottom-right pumpkin

// Maasa (0 = Jan ... 11 = Dec)
export const MONTHS = {
  snow: 11,  santa: 11,  bells: 11,  snowman: 11,
  kevumKokis: 3,  koha: 3,  oil_lamp: 3,
  boBranch: 4, buddhaBg: 4, stupa: 4, lanterns: 4,
  witch: 9,  ghosts: 9,   pumpkin: 9,
}

// Testing: true karoth maasaya balanne naha, true wela thiyena ewa hama welawema pennanawa
export const IGNORE_MONTH = false   

// ========= SPECIAL DAYS: top-right + bottom-left wenama images =========
// enabled: false karoth eka dinayak pennanne na
// Date rule 2 widiyak: { month, day }  ->  hama avurudde ema dinaya
//                      { month, nth, weekday } -> nth weekday (weekday: 0=Sunday ... 6=Saturday)
// before / after: dinaya patan gannata dina kihipayak kalin / passe dinawala penna
// month: 0 = Jan ... 11 = Dec
export const SPECIAL_DAYS = [
  {
    key: 'valentine',
    enabled: true,
    rule: { month: 1, day: 14 },            // Feb 14
    before: 0, after: 0,
    topRight: '/special/valentine-tr.png',
    bottomLeft: '/special/valentine-bl.png',
  },
  {
    key: 'womens', 
    enabled: true,
    rule: { month: 2, day: 8 },             // Mar 8
    before: 0, after: 0,
    topRight: '/special/womens-tr.png',
    bottomLeft: '/special/womens-bl.png',
  },
  {
    key: 'mothers', 
    enabled: true,
    rule: { month: 4, nth: 2, weekday: 0 }, // May, 2nd Sunday
    before: 1, after: 0,
    topRight: '/special/mothers-tr.png',
    bottomLeft: '/special/mothers-bl.png',
  },
  {
    key: 'fathers', 
    enabled: true,
    rule: { month: 5, nth: 3, weekday: 0 }, // June, 3rd Sunday
    before: 1, after: 0,
    topRight: '/special/fathers-tr.png',
    bottomLeft: '/special/fathers-bl.png',
  },
  {
    key: 'children', 
    enabled: true,
    rule: { month: 9, day: 1 },             // Oct 1 (Sri Lanka Children's Day)
    before: 0, after: 0,
    topRight: '/special/children-tr.png',
    bottomLeft: '/special/children-bl.png',
  },
  {
    key: 'halloween', enabled: true,
    rule: { month: 9, day: 31 },            // Oct 31
    before: 3, after: 0,                    // Oct 28 - 31 wenakan pennanawa
    topRight: '/special/halloween-tr.png',
    bottomLeft: '/special/halloween-bl.png',
    bottomRight: '/special/pumkin.png',            // optional
    bottomRightWidth: 80, 
  },
]

// Testing: key ekak danna ('mothers' wage). dina nowa hama welawema eka pennanawa. null = normal
export const FORCE_SPECIAL = null