//! The terminal colours, named by role, as 256-colour indexes.

const VIOLET: u8 = 183;
const AQUA: u8 = 6;
// Fixed: themes redefine index 8, some to near invisible.
const GREY: u8 = 244;

pub const TITLE: u8 = VIOLET;
pub const HINT: u8 = GREY;
pub const CURSOR: u8 = AQUA;
pub const ACTIVE: u8 = AQUA;
pub const CHECKED: u8 = VIOLET;
pub const UNCHECKED: u8 = GREY;
