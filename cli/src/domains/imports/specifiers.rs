use super::SOURCE_EXTENSIONS;
use std::path::{Path, PathBuf};

pub fn is_relative(specifier: &str) -> bool {
  matches!(specifier, "." | "..")
    || specifier.starts_with("./")
    || specifier.starts_with("../")
}

pub fn is_internal(specifier: &str) -> bool {
  specifier.starts_with("@maratus-")
}

pub fn package_name(specifier: &str) -> Option<&str> {
  let (first, rest) = specifier.split_once('/').unwrap_or((specifier, ""));
  if first.starts_with('@') {
    let second = rest.split('/').next()?;
    (!second.is_empty()).then(|| &specifier[..first.len() + 1 + second.len()])
  } else {
    (!first.is_empty()).then_some(first)
  }
}

/// The files that an import of `base` may mean.
pub fn candidates(base: &Path) -> impl Iterator<Item = PathBuf> + '_ {
  let exact = std::iter::once(base.to_owned());
  let js_as_ts: &[&str] = match base.extension().and_then(|ext| ext.to_str()) {
    Some("js") => &["ts", "tsx"],
    Some("jsx") => &["tsx"],
    Some("mjs") => &["mts"],
    Some("cjs") => &["cts"],
    _ => &[],
  };
  let appended = SOURCE_EXTENSIONS.iter().map(|extension| {
    let mut path = base.as_os_str().to_owned();
    path.push(format!(".{extension}"));
    path.into()
  });
  let index = SOURCE_EXTENSIONS
    .iter()
    .map(|extension| base.join(format!("index.{extension}")));
  exact
    .chain(js_as_ts.iter().map(|ext| base.with_extension(ext)))
    .chain(appended)
    .chain(index)
}
