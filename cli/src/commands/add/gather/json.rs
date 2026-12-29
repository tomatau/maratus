use crate::commands::add::AddError;
use crate::utils::files;
use serde::de::DeserializeOwned;
use std::path::Path;

pub fn read_required(path: &Path) -> Result<String, AddError> {
  files::read(path)?.ok_or_else(|| AddError::MissingFile(path.to_owned()))
}

pub fn read_json<T: DeserializeOwned>(path: &Path) -> Result<T, AddError> {
  parse_json(path, &read_required(path)?)
}

pub fn parse_json<T: DeserializeOwned>(
  path: &Path,
  text: &str,
) -> Result<T, AddError> {
  serde_json::from_str(text)
    .map_err(|error| AddError::Json(path.to_owned(), error))
}
