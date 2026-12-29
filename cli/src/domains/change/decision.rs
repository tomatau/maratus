//! What to do with one incoming file.

use super::Planned;
use crate::domains::record::{Record, Since};
use crate::utils::hash;

pub enum Decision {
  Write,
  /// Nothing to write, but the record learns of the file.
  Adopt,
  Leave,
  /// Writing would lose the person's work.
  Block,
}

pub fn decide(
  record: &Record,
  key: &str,
  file: &Planned,
  overwrite: bool,
) -> Decision {
  let Some(on_disk) = &file.on_disk else {
    return Decision::Write;
  };
  if hash::text(on_disk) == hash::text(&file.incoming) {
    return Decision::Adopt;
  }
  match record.since(key, &file.package, on_disk, &file.incoming) {
    // As `add` left it, so only a new incoming file replaces it.
    Some(Since {
      person_changed: false,
      incoming_changed: true,
    }) => Decision::Write,
    Some(Since {
      person_changed: false,
      incoming_changed: false,
    }) => Decision::Leave,
    _ if overwrite => Decision::Write,
    // The person's change stands while there is nothing new.
    Some(Since {
      incoming_changed: false,
      ..
    }) => Decision::Leave,
    _ => Decision::Block,
  }
}
