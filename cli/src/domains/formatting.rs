//! What `formatCommand` means.

#[derive(Debug, thiserror::Error)]
#[error("it has an unbalanced quote")]
pub struct UnbalancedQuote;

/// The program and its arguments, or nothing for a command that runs nothing.
/// Quotes keep spaces in a word. A backslash is itself, as Windows paths need.
pub fn words(command: &str) -> Result<Vec<String>, UnbalancedQuote> {
    if command.trim() == ":" {
        return Ok(Vec::new());
    }
    let mut words = Vec::new();
    let mut word = None::<String>;
    let mut quote = None;
    for c in command.chars() {
        match quote {
            Some(open) if c == open => quote = None,
            None if matches!(c, '"' | '\'') => {
                quote = Some(c);
                word.get_or_insert_default();
            }
            None if c.is_whitespace() => words.extend(word.take()),
            _ => word.get_or_insert_default().push(c),
        }
    }
    if quote.is_some() {
        return Err(UnbalancedQuote);
    }
    words.extend(word);
    Ok(words)
}
