//! The workspace paths in Maratus's `repo.yml`.

const WORKSPACES: [&str; 4] =
  ["  registry:", "  lib:", "  codemods:", "  packages:"];

/// Another project may have a `repo.yml` of its own.
pub fn is_maratus(text: &str) -> bool {
  text.contains("@maratus-registry/")
}

pub fn paths(text: &str) -> Result<Vec<&str>, &'static str> {
  WORKSPACES
    .into_iter()
    .map(|key| {
      let lines = text.lines().filter(|line| {
        let line = line.trim_start();
        !line.is_empty() && !line.starts_with('#')
      });
      let workspaces = section(lines, "workspaces:", "  ");
      section(workspaces, key, "    ")
        .find_map(|line| line.strip_prefix("    path: "))
        .and_then(scalar)
        .ok_or(key.trim().trim_end_matches(':'))
    })
    .collect()
}

fn section<'a>(
  lines: impl Iterator<Item = &'a str>,
  key: &'static str,
  indent: &'static str,
) -> impl Iterator<Item = &'a str> {
  lines
    .skip_while(move |line| {
      line.split('#').next().map(str::trim_end) != Some(key)
    })
    .skip(1)
    .take_while(move |line| line.starts_with(indent))
}

fn scalar(value: &str) -> Option<&str> {
  let value = value.trim();
  let (path, rest) = match value.as_bytes().first()? {
    b'\'' => value[1..].split_once('\'')?,
    b'"' => value[1..].split_once('"')?,
    b'#' | b'[' | b'{' | b'|' | b'>' | b'&' | b'*' | b'!' => return None,
    _ => (value.split(" #").next()?.trim_end(), ""),
  };
  let rest = rest.trim_start();
  (!path.is_empty() && (rest.is_empty() || rest.starts_with('#')))
    .then_some(path)
}
