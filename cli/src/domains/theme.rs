//! The theme file: one block of CSS custom properties, which a project fills in.

use crate::config::Style;
use std::collections::BTreeSet;
use std::ops::Range;

pub const FILE_NAME: &str = "maratus-theme.css";

/// The file's text with the missing tokens added, or `None` when nothing is
/// missing. Every byte already there stays.
pub fn add_tokens(
    existing: Option<&str>,
    style: Style,
    tokens: &BTreeSet<String>,
) -> Result<Option<String>, ThemeError> {
    let form = Form::of(style);
    let created;
    let text = match existing {
        Some(text) => text,
        None if tokens.is_empty() => return Ok(None),
        None => {
            created = form.new_file();
            &created
        }
    };
    let code = code_of(text);
    let block = form.block(&code)?;
    let declared = declared(&code[block.clone()]);
    let missing: Vec<_> = tokens
        .iter()
        .filter(|token| !declared.contains(token.as_str()))
        .collect();
    if missing.is_empty() {
        return Ok(None);
    }
    Ok(Some(insert(text, &code, block.end, form.indent, &missing)))
}

struct Form {
    /// The preludes that lead to the block, outermost first.
    path: &'static [&'static str],
    empty: &'static str,
    indent: &'static str,
    description: &'static str,
}

impl Form {
    fn of(style: Style) -> Self {
        match style {
            Style::TailwindCss => Self {
                path: &["@theme inline"],
                empty: "@theme inline {\n}\n",
                indent: "  ",
                description: "@theme inline block",
            },
            Style::CssFiles | Style::CssModules => Self {
                path: &["@layer theme", ":root"],
                empty: "@layer theme {\n  :root {\n  }\n}\n",
                indent: "    ",
                description: "@layer theme { :root { ... } } block",
            },
        }
    }

    fn new_file(&self) -> String {
        format!(
            "/*
Maratus theme tokens for installed components.

Import this file into your stylesheet entrypoint so the tokens are included in your build.

Constraints:
- Keep this file to a single {}.
- Replace initial values with theme values for your project.
- Tokens left as initial are excluded from the final CSS output.
*/
{}",
            self.description, self.empty
        )
    }

    /// The inside of the file's one theme block.
    fn block(&self, code: &str) -> Result<Range<usize>, ThemeError> {
        let wrong = || ThemeError(self.description);
        let mut open: Vec<(String, usize)> = Vec::new();
        let mut found = vec![Vec::new(); self.path.len()];
        let mut statement = 0;
        for (at, c) in code.char_indices() {
            match c {
                '{' => {
                    let prelude = code[statement..at].split_whitespace().collect::<Vec<_>>();
                    open.push((prelude.join(" "), at + 1));
                }
                '}' => {
                    let depth = open.len();
                    let leads_here = depth <= self.path.len()
                        && open
                            .iter()
                            .map(|(prelude, _)| prelude)
                            .eq(&self.path[..depth]);
                    let (_, start) = open.pop().ok_or_else(wrong)?;
                    if leads_here {
                        found[depth - 1].push(start..at);
                    }
                }
                ';' => {}
                _ => continue,
            }
            statement = at + 1;
        }
        if !open.is_empty() || found.iter().any(|blocks| blocks.len() != 1) {
            return Err(wrong());
        }
        found
            .pop()
            .and_then(|mut blocks| blocks.pop())
            .ok_or_else(wrong)
    }
}

/// The text with comments blanked and strings filled in, byte for byte, so
/// that neither can look like CSS.
fn code_of(text: &str) -> String {
    let mut code = text.as_bytes().to_vec();
    let mut at = 0;
    while at < code.len() {
        let (end, fill) = match code[at] {
            b'/' if code.get(at + 1) == Some(&b'*') => (
                text[at + 2..]
                    .find("*/")
                    .map_or(code.len(), |end| at + end + 4),
                b' ',
            ),
            quote @ (b'"' | b'\'') => {
                let mut end = at + 1;
                while end < code.len() && code[end] != quote && code[end] != b'\n' {
                    end += if code[end] == b'\\' { 2 } else { 1 };
                }
                ((end + 1).min(code.len()), b'_')
            }
            _ => {
                at += 1;
                continue;
            }
        };
        code[at..end].fill(fill);
        at = end;
    }
    String::from_utf8(code).expect("whole characters are replaced")
}

fn declared(block: &str) -> BTreeSet<&str> {
    block
        .split(['{', ';', '}'])
        .filter_map(|statement| statement.split_once(':'))
        .map(|(name, _)| name.trim())
        .collect()
}

/// Adds the tokens before the brace at `close`.
fn insert(text: &str, code: &str, close: usize, indent: &str, tokens: &[&String]) -> String {
    let newline = if text.contains("\r\n") { "\r\n" } else { "\n" };
    let declarations: String = tokens
        .iter()
        .map(|token| format!("{indent}{token}: initial;{newline}"))
        .collect();
    let line = code[..close].rfind('\n').map_or(0, |at| at + 1);
    let mut result = text.to_owned();
    if text[line..close].trim().is_empty() {
        result.insert_str(line, &declarations);
    } else {
        result.insert_str(close, &format!("{newline}{declarations}"));
    }
    // A last declaration may leave its `;` out, until another follows it.
    let last = code[..close].trim_end();
    if !last.ends_with([';', '{', '}']) {
        result.insert(last.len(), ';');
    }
    result
}

#[derive(Debug, thiserror::Error)]
#[error("it must contain exactly one {0}")]
pub struct ThemeError(&'static str);
