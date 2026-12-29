use crate::domains::package::{Dependencies, PackageName};
use crate::utils::paths::clean;
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};

const SOURCE_EXTENSIONS: &[&str] = &["ts", "tsx", "js", "jsx", "mjs", "cjs", "mts", "cts"];

pub fn is_source(path: &Path) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .is_some_and(|ext| SOURCE_EXTENSIONS.contains(&ext))
}

pub struct Source {
    pub imports: Vec<String>,
    pub exports_hook: bool,
}

#[derive(Clone, Copy, PartialEq)]
enum Token<'a> {
    Word(&'a str),
    Text(&'a str),
    Symbol(u8),
}

/// Reads what Maratus's own sources import and export. It skips comments, but
/// is no parser: `require` and computed specifiers go unseen.
pub fn inspect(text: &str) -> Source {
    use Token::{Symbol, Text, Word};

    let tokens = tokens(text);
    let mut source = Source {
        imports: Vec::new(),
        exports_hook: false,
    };
    for (index, token) in tokens.iter().enumerate() {
        let rest = &tokens[index + 1..];
        match (token, rest) {
            (Word("from" | "import"), [Text(specifier), ..])
            | (Word("import"), [Symbol(b'('), Text(specifier), ..]) => {
                source.imports.push((*specifier).to_owned());
            }
            (Word("export"), _) => source.exports_hook |= declares_hook(rest),
            _ => {}
        }
    }
    source
}

fn declares_hook(tokens: &[Token<'_>]) -> bool {
    let mut words = tokens.iter().filter(|token| {
        !matches!(
            token,
            Token::Word("default" | "async") | Token::Symbol(b'*')
        )
    });
    let declares = matches!(
        words.next(),
        Some(Token::Word("function" | "const" | "let" | "var"))
    );
    declares
        && matches!(words.next(), Some(Token::Word(name)) if name
            .strip_prefix("use")
            .and_then(|rest| rest.bytes().next())
            .is_some_and(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == b'_'))
}

/// The code's words, string literals, and symbols.
fn tokens(text: &str) -> Vec<Token<'_>> {
    let bytes = text.as_bytes();
    let is_word = |c: u8| c.is_ascii_alphanumeric() || c == b'_' || c == b'$' || !c.is_ascii();
    let mut tokens = Vec::new();
    // The brace depth at which each open template literal resumes.
    let mut templates = Vec::new();
    let mut depth = 0;
    let mut at = 0;
    while at < bytes.len() {
        let start = at;
        at += 1;
        match bytes[start] {
            b'/' if bytes.get(at) == Some(&b'/') => {
                at = text[start..]
                    .find('\n')
                    .map_or(bytes.len(), |end| start + end);
            }
            b'/' if bytes.get(at) == Some(&b'*') => {
                at = text[at + 1..]
                    .find("*/")
                    .map_or(bytes.len(), |end| at + 1 + end + 2);
            }
            quote @ (b'\'' | b'"') => {
                // An unpaired quote, as in JSX text, is only a symbol.
                match closing(bytes, at, quote) {
                    Some(end) => {
                        tokens.push(Token::Text(&text[at..end]));
                        at = end + 1;
                    }
                    None => tokens.push(Token::Symbol(quote)),
                }
            }
            b'/' if starts_pattern(tokens.last()) => match closing(bytes, at, b'/') {
                Some(end) => at = end + 1,
                None => tokens.push(Token::Symbol(b'/')),
            },
            b'`' => at = skip_template(bytes, at, depth, &mut templates),
            b'}' if templates.last() == Some(&depth) => {
                templates.pop();
                at = skip_template(bytes, at, depth, &mut templates);
            }
            c if is_word(c) => {
                while bytes.get(at).is_some_and(|&c| is_word(c)) {
                    at += 1;
                }
                tokens.push(Token::Word(&text[start..at]));
            }
            c if c.is_ascii_whitespace() => {}
            c => {
                match c {
                    b'{' => depth += 1,
                    b'}' => depth -= 1,
                    _ => {}
                }
                tokens.push(Token::Symbol(c));
            }
        }
    }
    tokens
}

/// Where the literal that starts at `at` ends, if it ends on its own line.
fn closing(bytes: &[u8], mut at: usize, end: u8) -> Option<usize> {
    let mut in_class = false;
    while let Some(&c) = bytes.get(at) {
        match c {
            b'\\' => at += 1,
            b'\n' => return None,
            b'[' if end == b'/' => in_class = true,
            b']' => in_class = false,
            _ if c == end && !in_class => return Some(at),
            _ => {}
        }
        at += 1;
    }
    None
}

/// Skips template text, up to its end or its next `${`.
fn skip_template(bytes: &[u8], mut at: usize, depth: i32, templates: &mut Vec<i32>) -> usize {
    while let Some(&c) = bytes.get(at) {
        match c {
            b'\\' => at += 1,
            b'`' => return at + 1,
            b'$' if bytes.get(at + 1) == Some(&b'{') => {
                templates.push(depth);
                return at + 2;
            }
            _ => {}
        }
        at += 1;
    }
    at
}

/// Whether a `/` here opens a regular expression, rather than divides or closes
/// a JSX tag.
fn starts_pattern(previous: Option<&Token<'_>>) -> bool {
    match previous {
        None => true,
        Some(Token::Symbol(c)) => !matches!(c, b')' | b']' | b'}' | b'<'),
        Some(Token::Word(word)) => matches!(*word, "return" | "typeof" | "case"),
        Some(Token::Text(_)) => false,
    }
}

pub fn is_relative(specifier: &str) -> bool {
    matches!(specifier, "." | "..") || specifier.starts_with("./") || specifier.starts_with("../")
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

#[derive(Debug, thiserror::Error)]
pub enum ImportError {
    #[error("cannot resolve import '{specifier}' in {}", path.display())]
    Unresolved { path: PathBuf, specifier: String },
    #[error("cannot resolve import '{specifier}' in {}: not a declared dependency", path.display())]
    Undeclared { path: PathBuf, specifier: String },
}

/// The Maratus packages that a file imports, each of which must be one that
/// its own package depends on.
pub fn internal<'a>(
    path: &Path,
    specifiers: &[String],
    depended_on: &'a BTreeMap<String, PackageName>,
) -> Result<Vec<&'a PackageName>, ImportError> {
    specifiers
        .iter()
        .filter(|specifier| is_internal(specifier))
        .map(|specifier| {
            depended_on
                .get(specifier)
                .ok_or_else(|| unresolved(path, specifier))
        })
        .collect()
}

/// The npm packages that a rewritten file imports. Anything else it imports
/// must be a file that is written with it.
pub fn external<'a>(
    path: &Path,
    specifiers: &'a [String],
    written: &BTreeSet<&Path>,
    declared: &Dependencies,
) -> Result<Vec<&'a str>, ImportError> {
    let mut packages = Vec::new();
    for specifier in specifiers {
        if is_internal(specifier) {
            return Err(unresolved(path, specifier));
        }
        if is_relative(specifier) {
            let folder = path.parent().expect("a placed file has a folder");
            let base = clean(&folder.join(specifier));
            if !candidates(&base).any(|file| written.contains(file.as_path())) {
                return Err(unresolved(path, specifier));
            }
            continue;
        }
        let package = package_name(specifier)
            .filter(|name| declared.declares(name))
            .ok_or_else(|| ImportError::Undeclared {
                path: path.into(),
                specifier: specifier.clone(),
            })?;
        packages.push(package);
    }
    Ok(packages)
}

fn is_internal(specifier: &str) -> bool {
    specifier.starts_with("@maratus-")
}

fn unresolved(path: &Path, specifier: &str) -> ImportError {
    ImportError::Unresolved {
        path: path.into(),
        specifier: specifier.into(),
    }
}
