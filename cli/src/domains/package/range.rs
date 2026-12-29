//! One range for an npm package that two Maratus packages declare.

use super::{PackageError, PackageName};

/// A range, and the package that declares it.
pub type Declared<'a> = (&'a str, &'a PackageName);

pub fn choose<'a>(
  name: &str,
  held: Declared<'a>,
  new: Declared<'a>,
) -> Result<Declared<'a>, PackageError> {
  match narrower(held.0, new.0) {
    Some(chosen) if chosen == held.0 => Ok(held),
    Some(_) => Ok(new),
    None => Err(PackageError::RangeConflict {
      name: name.to_owned(),
      first: format!("{} declares {}", held.1.installed_as(), held.0),
      second: format!("{} declares {}", new.1.installed_as(), new.0),
    }),
  }
}

/// The range whose versions all satisfy the other too. Only equal ranges, and
/// carets of one major version, are compared.
fn narrower<'a>(first: &'a str, second: &'a str) -> Option<&'a str> {
  if first == second {
    return Some(first);
  }
  let (first_floor, second_floor) = (caret_floor(first)?, caret_floor(second)?);
  (first_floor[0] == second_floor[0]).then_some(if first_floor > second_floor {
    first
  } else {
    second
  })
}

/// `^1.2.3` as its numbers. A `^0` range is narrower than a major, so it has
/// none.
fn caret_floor(range: &str) -> Option<[u64; 3]> {
  let parts = range.strip_prefix('^')?.split('.');
  let numbers: Vec<u64> =
    parts.map(str::parse).collect::<Result<_, _>>().ok()?;
  let floor: [u64; 3] = numbers.try_into().ok()?;
  (floor[0] > 0).then_some(floor)
}
