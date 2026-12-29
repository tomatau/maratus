//! `maratus-components.json`: what `add` installed, and what it wrote.

use crate::config::Style;
use crate::utils::hash;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

pub const FILE_NAME: &str = "maratus-components.json";
const VERSION: u32 = 1;

/// Maps are sorted, so version control shows small diffs.
#[derive(Deserialize, Serialize)]
pub struct Record {
  version: u32,
  #[serde(default)]
  components: BTreeMap<String, Component>,
  /// By `/`-separated path from the record's folder.
  #[serde(default)]
  files: BTreeMap<String, Written>,
}

#[derive(Deserialize, Serialize)]
pub struct Component {
  pub package: String,
  pub version: String,
  pub style: Style,
}

#[derive(Deserialize, Serialize)]
struct Written {
  /// Whose file it is, as the package manager names it.
  package: String,
  /// The text `add` was given, which says whether the incoming file changed.
  incoming: String,
  /// The file after formatting, which says whether the person changed it.
  written: String,
}

#[derive(Debug, thiserror::Error)]
pub enum RecordError {
  #[error("{0}")]
  Read(serde_json::Error),
  #[error(
    "version {0} is newer than this CLI supports; \
     upgrade with `npm install -g @maratus/cli@latest`"
  )]
  NewVersion(u32),
}

/// How a file on disk, and the incoming one, compare with what `add` last did.
pub struct Since {
  pub person_changed: bool,
  pub incoming_changed: bool,
}

impl Default for Record {
  fn default() -> Self {
    Self {
      version: VERSION,
      components: BTreeMap::new(),
      files: BTreeMap::new(),
    }
  }
}

impl Record {
  pub fn parse(text: &str) -> Result<Self, RecordError> {
    #[derive(Deserialize)]
    struct Version {
      version: u32,
    }
    let Version { version } =
      serde_json::from_str(text).map_err(RecordError::Read)?;
    if version > VERSION {
      return Err(RecordError::NewVersion(version));
    }
    serde_json::from_str(text).map_err(RecordError::Read)
  }

  pub fn render(&self) -> String {
    let text =
      serde_json::to_string_pretty(self).expect("a record is plain JSON");
    text + "\n"
  }

  pub fn set_component(&mut self, name: String, component: Component) {
    self.components.insert(name, component);
  }

  pub fn owner(&self, path: &str) -> Option<&str> {
    self.files.get(path).map(|last| last.package.as_str())
  }

  /// Nothing for a file that `add` has not written for `package`.
  pub fn since(
    &self,
    path: &str,
    package: &str,
    on_disk: &[u8],
    incoming: &[u8],
  ) -> Option<Since> {
    let last = self.files.get(path).filter(|last| last.package == package);
    last.map(|last| Since {
      person_changed: hash::text(on_disk) != last.written,
      incoming_changed: hash::text(incoming) != last.incoming,
    })
  }

  pub fn set_file(
    &mut self,
    path: String,
    package: String,
    incoming: &[u8],
    on_disk: &[u8],
  ) {
    let written = Written {
      package,
      incoming: hash::text(incoming),
      written: hash::text(on_disk),
    };
    self.files.insert(path, written);
  }
}
