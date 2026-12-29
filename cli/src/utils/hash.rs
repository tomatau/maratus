/// The 64-bit FNV-1a of `bytes`, in hex, with CRLF read as LF. It finds edits,
/// and resists no attacker. Unlike std's hashers, it is the same in every
/// build.
pub fn text(bytes: &[u8]) -> String {
  let mut hash = 0xcbf2_9ce4_8422_2325_u64;
  for (at, byte) in bytes.iter().enumerate() {
    if *byte == b'\r' && bytes.get(at + 1) == Some(&b'\n') {
      continue;
    }
    hash = (hash ^ u64::from(*byte)).wrapping_mul(0x0100_0000_01b3);
  }
  format!("{hash:016x}")
}
